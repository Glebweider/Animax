import { useCallback } from "react";
import { useAlert } from "@Components/alert/AlertContext";
import { apiRequest } from "@Utils/api/rest/api";


interface IRegistrationParams {
	email: string;
	password: string;
	interests: string;
	fullName: string;
	nickname: string;
	phoneNumber: string;
	avatarUri?: string | null;
	pushToken?: string;
}

const useAuthSignUp = () => {
	const { showAlert } = useAlert();

	const authSignUp = useCallback(async ({
		email,
		password,
		interests,
		fullName,
		nickname,
		phoneNumber,
		avatarUri,
		pushToken,
	}: IRegistrationParams) => {
		try {
			const formData = new FormData();

			if (avatarUri) {
				formData.append("avatar", {
					uri: avatarUri,
					name: "avatar.jpg",
					type: "image/jpeg",
				} as any);
			}

			formData.append("email", email);
			formData.append("password", password);
			formData.append("interests", interests);
			formData.append("fullname", fullName);
			formData.append("nickname", nickname);
			formData.append("phonenumber", phoneNumber);
			formData.append("pushToken", pushToken ?? "");

			return await apiRequest<string>("/auth/register", {
				method: "POST",
				isMultipart: true,
				body: formData,
			});
		} catch (error) {
			if (error instanceof Error) {
				showAlert(error.message);
			} else {
				showAlert("Registration failed");
			}

			return null;
		}
	}, [showAlert]);

	return { authSignUp };
};

export default useAuthSignUp;