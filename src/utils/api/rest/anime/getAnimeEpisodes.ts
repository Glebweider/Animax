import { useCallback } from "react";
import { useAlert } from "@Components/alert/AlertContext";

const useGetAnimeEpisodes = () => {
	const { showAlert } = useAlert();

	const getAnimeEpisodes = useCallback(async (animeName: string) => {
		const controller = new AbortController();
		const timeoutId = setTimeout(() => {
			controller.abort();
		}, 40000);

		try {
			const response = await fetch(`${process.env.EXPO_PUBLIC_ANILIBIRTY_API_URL}/api/v1/anime/releases/${encodeURIComponent(animeName)}`, {
				method: 'GET',
				signal: controller.signal,
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json',
				},
			});

			if (!response.ok) {
				return null;
			}

			return await response.json();
		} catch (error: unknown) {
			if (error instanceof Error && error.name === 'AbortError') {
				showAlert('Request timeout.');
			} else if (error instanceof Error) {
				showAlert(`Error: ${error.message}`);
			} else {
				showAlert('Failed to load episodes.');
			}
			return null;
		} finally {
			clearTimeout(timeoutId);
		}
	}, [showAlert]);

	return { getAnimeEpisodes };
};

export default useGetAnimeEpisodes;
