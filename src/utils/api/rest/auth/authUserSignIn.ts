import { useCallback } from "react";
import { useAlert } from "@Components/alert/AlertContext";
import { apiRequest } from "@Utils/api/rest/api";

interface iAuthSignIn {
	email: string;
	password: string;
	pushToken?: string;
}

const useAuthSignIn = () => {
	const { showAlert } = useAlert();

	const authSignIn = useCallback(async ({ email, password, pushToken }: iAuthSignIn) => {
		try {
			return await apiRequest<string>(
				`/auth/login`,
				{
					method: 'POST',
					body: {
						email,
						password,
						pushToken: pushToken ?? '',
					}
				},
			);
		} catch (error) {
			if (error instanceof Error) {
				showAlert(error.message);
			}

			return;
		}
	}, [showAlert]);

	return { authSignIn };
};

export default useAuthSignIn;
