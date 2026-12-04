import {
    authTransport,
    replaceSessionCredentials,
    withFreshSession
} from "@/apis/axios";

import type {
    AuthResponse,
    ChangePasswordInput,
    ConfirmEmailChangeInput,
    EmailChangeRequest,
    RequestEmailChangeInput
} from "@/types/auth";

export const accountSecurityService = {
    changePassword(
        input: ChangePasswordInput
    ): Promise<AuthResponse> {
        return replaceSessionCredentials(
            async (accessToken) => {
                const { data } =
                    await authTransport.post<AuthResponse>(
                        "/auth/change-password",
                        input,
                        {
                            headers: {
                                Authorization: `Bearer ${accessToken}`
                            }
                        }
                    );

                return data;
            }
        );
    },

    requestEmailChange(
        input: RequestEmailChangeInput
    ): Promise<EmailChangeRequest> {
        return withFreshSession(async (accessToken) => {
            const { data } =
                await authTransport.post<EmailChangeRequest>(
                    "/auth/email-change/request",
                    input,
                    {
                        headers: {
                            Authorization: `Bearer ${accessToken}`
                        }
                    }
                );

            return data;
        });
    },

    confirmEmailChange(
        input: ConfirmEmailChangeInput
    ): Promise<AuthResponse> {
        return replaceSessionCredentials(
            async (accessToken) => {
                const { data } =
                    await authTransport.post<AuthResponse>(
                        "/auth/email-change/confirm",
                        input,
                        {
                            headers: {
                                Authorization: `Bearer ${accessToken}`
                            }
                        }
                    );

                return data;
            }
        );
    }
};