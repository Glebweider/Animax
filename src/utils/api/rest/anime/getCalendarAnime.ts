import { useCallback } from "react";
import { useAlert } from "@Components/alert/AlertContext";

const useGetCalendarAnime = () => {
	const { showAlert } = useAlert();

	const getCalendarAnime = useCallback(async () => {
		try {
			const response = await fetch(`${process.env.EXPO_PUBLIC_SHIKIMORI_API_URL}/api/calendar`, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json',
				},
			});

			if (response.ok) {
				return await response.json();
			} else {
				const errorData = await response.text();
				showAlert(errorData);
				return null;
			}
		} catch (error: unknown) {
			showAlert(error instanceof Error ? error.message : 'Failed to load calendar');
			return null;
		}
	}, [showAlert]);

	return { getCalendarAnime };
};

export default useGetCalendarAnime;
