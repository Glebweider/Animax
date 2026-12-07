import * as Notifications from 'expo-notifications';


Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
});

const sendNotification = async (title: string, content: string) => {
    try {
        const { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') return;

        await Notifications.scheduleNotificationAsync({
            content: {
                title: title,
                body: content,
            },
            trigger: null,
        });
    } catch (error) {
        console.warn('[Notifications] Failed to schedule notification:', error);
    }
};

export default sendNotification;