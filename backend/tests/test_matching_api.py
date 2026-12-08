"""Tests for interests, opt-in and matching, and my groups."""
from flask_jwt_extended import create_access_token


def token_for(app, user_id, role="student"):
    """An Authorization header for this user."""
    with app.app_context():
        token = create_access_token(identity=str(user_id), additional_claims={"role": role})
    return {"Authorization": f"Bearer {token}"}


def join(client, app, event_id, user_id, interests):
    """Opt in to an event and return the response."""
    return client.post(f"/api/events/{event_id}/optin", json={"interests": interests}, headers=token_for(app, user_id))


def test_interests_are_the_fixed_list(client):
    """Anyone can read the 8 interests."""
    body = client.get("/api/interests").get_json()

    assert body["interests"] == ["music", "sport", "gaming", "arts", "food", "socialising", "first_year", "international"]


def test_first_student_starts_a_new_group(client, app, event_with_students):
    """No groups yet: the first student gets a new group, not ready yet."""
    event_id, (sara,) = event_with_students(1)

    response = join(client, app, event_id, sara, ["music", "food"])

    assert response.status_code == 201
    group = response.get_json()
    assert group["ready"] is False
    assert group["members"] == [{"name": "S", "interests": ["music", "food"], "is_me": True}]


def test_students_with_a_shared_interest_join_the_same_group(client, app, event_with_students):
    """At least one shared interest is enough to join a group."""
    event_id, (a, b) = event_with_students(2)

    first = join(client, app, event_id, a, ["music"]).get_json()
    second = join(client, app, event_id, b, ["music", "sport"]).get_json()

    assert second["id"] == first["id"]


def test_no_shared_interest_means_a_new_group(client, app, event_with_students):
    """Students with nothing in common are not put together."""
    event_id, (a, b) = event_with_students(2)

    first = join(client, app, event_id, a, ["music"]).get_json()
    second = join(client, app, event_id, b, ["gaming"]).get_json()

    assert second["id"] != first["id"]


def test_the_group_with_most_shared_interests_wins(client, app, event_with_students):
    """Music fans and food lovers: someone who likes both food and arts joins the food group."""
    event_id, (a, b, c) = event_with_students(3)
    music = join(client, app, event_id, a, ["music"]).get_json()["id"]
    food = join(client, app, event_id, b, ["food", "arts"]).get_json()["id"]

    chosen = join(client, app, event_id, c, ["music", "food", "arts"]).get_json()["id"]

    assert chosen == food != music


def test_a_tie_goes_to_the_bigger_group(client, app, event_with_students):
    """Same shared interests: the bigger group fills up first."""
    event_id, (a, b, c, d) = event_with_students(4)
    big = join(client, app, event_id, a, ["music"]).get_json()["id"]
    join(client, app, event_id, b, ["music"])
    small = join(client, app, event_id, c, ["sport"]).get_json()["id"]

    chosen = join(client, app, event_id, d, ["music", "sport"]).get_json()["id"]

    assert chosen == big != small


def test_group_is_ready_at_3_and_full_at_4(client, app, event_with_students):
    """3 members make it ready; the 5th student starts a new group."""
    event_id, students = event_with_students(5)
    groups = [join(client, app, event_id, s, ["music"]).get_json() for s in students]

    assert groups[1]["ready"] is False
    assert groups[2]["ready"] is True
    assert len({g["id"] for g in groups[:4]}) == 1
    assert groups[4]["id"] != groups[0]["id"]


def test_no_ticket_is_403(client, app, event_with_students, auth_header):
    """Only ticket holders can join."""
    event_id, _ = event_with_students(0)
    headers, _ = auth_header("student")

    response = client.post(f"/api/events/{event_id}/optin", json={"interests": ["music"]}, headers=headers)

    assert response.status_code == 403
    assert response.get_json()["error"] == "no_ticket"


def test_joining_twice_is_409(client, app, event_with_students):
    """One opt-in per student per event."""
    event_id, (sara,) = event_with_students(1)
    join(client, app, event_id, sara, ["music"])

    response = join(client, app, event_id, sara, ["food"])

    assert response.status_code == 409


def test_bad_interests_are_400(client, app, event_with_students):
    """Unknown or empty interests are refused."""
    event_id, (sara,) = event_with_students(1)

    assert join(client, app, event_id, sara, ["knitting"]).status_code == 400
    assert join(client, app, event_id, sara, []).status_code == 400


def test_unknown_event_is_404(client, app, event_with_students):
    """No event, no opt-in."""
    _, (sara,) = event_with_students(1)

    assert join(client, app, 999999, sara, ["music"]).status_code == 404


def test_staff_cannot_opt_in(client, auth_header, event_with_students):
    """Buddy Finder is for students."""
    event_id, _ = event_with_students(0)
    headers, _ = auth_header("staff")

    response = client.post(f"/api/events/{event_id}/optin", json={"interests": ["music"]}, headers=headers)

    assert response.status_code == 403


def test_my_groups_shows_members_without_emails(client, app, event_with_students):
    """My groups lists the event and each member's first name and interests, never emails."""
    event_id, (a, b) = event_with_students(2)
    join(client, app, event_id, a, ["music"])
    join(client, app, event_id, b, ["music"])

    groups = client.get("/api/me/groups", headers=token_for(app, a)).get_json()

    assert len(groups) == 1
    assert groups[0]["event"]["id"] == event_id
    assert [m["is_me"] for m in groups[0]["members"]] == [True, False]
    assert "email" not in str(groups)


def test_my_groups_needs_login(client):
    """No token, no groups."""
    assert client.get("/api/me/groups").status_code == 401



def leave(client, app, event_id, user_id):
    """Leave Buddy Finder for an event and return the response."""
    return client.delete(f"/api/events/{event_id}/optin", headers=token_for(app, user_id))


def test_leaving_makes_a_ready_group_wait_again(client, app, event_with_students):
    """3 members and one leaves: the group is no longer ready."""
    event_id, (a, b, c) = event_with_students(3)
    for student in (a, b, c):
        join(client, app, event_id, student, ["music"])

    response = leave(client, app, event_id, c)

    assert response.status_code == 204
    group = client.get("/api/me/groups", headers=token_for(app, a)).get_json()[0]
    assert group["ready"] is False
    assert len(group["members"]) == 2


def test_the_last_one_to_leave_removes_the_group(client, app, event_with_students, connect):
    """No empty groups are left behind."""
    event_id, (sara,) = event_with_students(1)
    group_id = join(client, app, event_id, sara, ["music"]).get_json()["id"]

    leave(client, app, event_id, sara)

    assert connect().execute("SELECT count(*) FROM buddy_groups WHERE id = %s", (group_id,)).fetchone()[0] == 0


def test_after_leaving_a_student_can_join_again(client, app, event_with_students):
    """Leaving is not forever."""
    event_id, (sara,) = event_with_students(1)
    join(client, app, event_id, sara, ["music"])
    leave(client, app, event_id, sara)

    assert join(client, app, event_id, sara, ["food"]).status_code == 201


def test_leaving_without_joining_is_404(client, app, event_with_students):
    """You can't leave what you never joined."""
    event_id, (sara,) = event_with_students(1)

    assert leave(client, app, event_id, sara).status_code == 404