/** Authentication contract from Flask UserSchema and TokenSchema. */
export type UserRole = 'student' | 'staff';
export interface User { id: number; name: string; email: string; role: UserRole }
export interface LoginRequest { email: string; password: string }
export interface RegisterRequest extends LoginRequest { name: string }
export interface LoginResponse { access_token: string; user: User }
