import * as Notifications from 'expo-notifications';

export async function registerForPushNotificationsAsync(): Promise<string | undefined> {
	let token: string | undefined;

	const { status: existingStatus } = await Notifications.getPermissionsAsync();
	let finalStatus = existingStatus;

	if (existingStatus !== 'granted') {
		const { status } = await Notifications.requestPermissionsAsync();
		finalStatus = status;
	}

	if (finalStatus !== 'granted') {
		return;
	}

	try {
		token = (await Notifications.getExpoPushTokenAsync()).data;
	} catch (error) {
		console.log(error)
	}

	return token;
}
