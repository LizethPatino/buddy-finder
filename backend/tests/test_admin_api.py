"""Tests for GET /api/admin/stats, which reads the event_stats view as bf_analytics."""


def test_staff_sees_totals_and_per_event_counts(client, auth_header, event_with_students, connect):
    quiz, students = event_with_students(3)
    empty, _ = event_with_students(0)
    conn = connect()
    group = conn.execute("INSERT INTO buddy_groups (event_id) VALUES (%s) RETURNING id", (quiz,)).fetchone()[0]
    conn.execute("INSERT INTO optins (user_id, event_id, group_id, interests) VALUES (%s, %s, %s, ARRAY['music'])", (students[0], quiz, group))
    conn.execute("INSERT INTO optins (user_id, event_id, interests) VALUES (%s, %s, ARRAY['games'])", (students[1], quiz))

    response = client.get("/api/admin/stats", headers=auth_header("staff")[0])

    assert response.status_code == 200
    body = response.get_json()
    assert body["totals"] == {"events": 2, "tickets": 3, "optins": 2, "looking": 1, "groups": 1}
    by_id = {row["event_id"]: row for row in body["events"]}
    assert by_id[quiz] == {
        "event_id": quiz, "title": "Quiz", "starts_at": by_id[quiz]["starts_at"],
        "ticket_count": 3, "optin_count": 2, "looking_count": 1, "group_count": 1,
    }
    assert by_id[empty]["ticket_count"] == 0


def test_stats_with_no_events(client, auth_header):
    body = client.get("/api/admin/stats", headers=auth_header("staff")[0]).get_json()
    assert body == {"totals": {"events": 0, "tickets": 0, "optins": 0, "looking": 0, "groups": 0}, "events": []}


def test_stats_need_a_login(client):
    assert client.get("/api/admin/stats").status_code == 401


def test_students_cannot_see_stats(client, auth_header):
    response = client.get("/api/admin/stats", headers=auth_header("student")[0])
    assert response.status_code == 403
    assert response.get_json()["error"] == "forbidden"

