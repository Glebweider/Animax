import { Platform } from 'react-native';

import { getTokenFromStorage } from '@Utils/functions';
import { i18n } from '@Utils/localization';


interface IRequestOptions extends RequestInit {
	token?: boolean;
	body?: any;
	isMultipart?: boolean;
	rawBody?: BodyInit;
}

export const apiRequest = async <T>(
	endpoint: string,
	options: IRequestOptions = {},
): Promise<T> => {
	try {
		const {
			token: useToken,
			isMultipart,
			rawBody,
			headers: customHeaders,
			body: requestBody,
			...fetchOptions
		} = options;

		const headers: Record<string, string> = {
			Accept: 'application/json',
			'X-Device-Platform': Platform.OS,
			'X-Request-Source': 'app',
			'locale': i18n.locale,
			...(!isMultipart ? { 'Content-Type': 'application/json' } : {}),
			...(customHeaders as Record<string, string> | undefined),
		};

		if (useToken) {
			const authToken = getTokenFromStorage();
			if (authToken) {
				headers['Authorization'] = authToken;
			}
		}

		const body =
			rawBody ??
			(requestBody !== undefined
				? isMultipart
					? requestBody // FormData
					: JSON.stringify(requestBody)
				: undefined);

		const response = await fetch(
			`${process.env.EXPO_PUBLIC_API_URL}/api${endpoint}`, {
			...fetchOptions,
			headers,
			body
		});

		const text = await response.text();

		let data: any;
		const contentType = response.headers.get('content-type');

		if (contentType?.includes('application/json')) {
			try {
				data = text ? JSON.parse(text) : null;
			} catch {
				data = text;
			}
		} else {
			data = text || null;
		}

		if (!response.ok) {
			const message =
				data?.message ||
				data?.error ||
				(typeof data === 'string' ? data : null) ||
				'Request failed';

			throw new Error(message);
		}

		return data as T;
	} catch (error: unknown) {
		if (error instanceof Error) {
			console.error('[API ERROR]', error.message);
			throw error;
		}

		throw new Error('Unknown network error');
	}
};