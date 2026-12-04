export type UserRole = "admin" | "operator" | "client";

export interface AuthUser {
    id: string;
    email: string;
    name?: string | null;
    roles: UserRole[];
}

export interface LoginDto {
    email: string;
    password: string;
}

export interface RegisterDto {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
}

export interface AuthResponse {
    accessToken: string;
    message: string;
    user: AuthUser;
}
export interface ForgotPasswordDto {
    email: string;
}

export interface VerifyOtpDto {
    email: string;
    otp: string;
}

export interface VerifyOtpResponse {
    resetToken: string;
    message: string;
}

export interface ResetPasswordDto {
    newPassword: string;
    confirmPassword: string;
}

export interface ChangePasswordInput {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}
export interface RequestEmailChangeInput {
    newEmail: string;
    currentPassword: string;
}

export interface EmailChangeRequest {
    message: string;
    requestId: string;
    pending_email: string;
    expires_at: string;
    resend_available_at: string;
}

export interface ConfirmEmailChangeInput {
    requestId: string;
    code: string;
}