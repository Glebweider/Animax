import React, { useCallback, useState } from 'react';
import globalStyles from '@Styles/index';
import { StyleSheet, View, Text } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

// Components
import BackButton from '@Components/buttons/Back';
import ToggleSwitch from '@Components/ToggleSwitch';
import ApplyButton from '@Components/buttons/Apply';

// Redux
import { RootState } from '@Redux/store';
import { IUserNotificationSettings, setAlertSettings } from '@Redux/reducers/userReducer';

//Utils
import { i18n } from '@Utils/localization';

// Rest
import useUpdateNotificationSettings from '@Rest/settings/updateNotificationSettings';


const notificationFields: { key: keyof IUserNotificationSettings; labelKey: string }[] = [
    { key: 'generalNotification', labelKey: 'notification.generalNotification' },
    { key: 'appUpdates', labelKey: 'notification.appUpdates' },
    { key: 'newEpisodes', labelKey: 'notification.newEpisodes' },
    { key: 'newReleases', labelKey: 'notification.newReleases' },
    { key: 'subscription', labelKey: 'notification.subscription' },
];

const NotificationScreen = ({ navigation }: any) => {
    const dispatch = useDispatch();
    const userState = useSelector((state: RootState) => state.userReducer);
    const [notificationSettings, setNotificationSettings] = useState<IUserNotificationSettings>(userState.notificationSettings);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const { updateNotificationSettings } = useUpdateNotificationSettings();

    const hasChanges = notificationFields.some(
        ({ key }) => notificationSettings[key] !== userState.notificationSettings[key]
    );

    const handleToggle = useCallback((key: keyof IUserNotificationSettings, value: boolean) => {
        setNotificationSettings(prev => ({ ...prev, [key]: value }));
    }, []);

    const update = useCallback(async () => {
        if (isSubmitting || !hasChanges) return;
        setIsSubmitting(true);

        try {
            const data = await updateNotificationSettings(notificationSettings);
            if (data) {
                dispatch(setAlertSettings(notificationSettings));
            }
        } finally {
            setIsSubmitting(false);
        }
    }, [isSubmitting, hasChanges, notificationSettings, dispatch, updateNotificationSettings]);

    return (
        <View style={styles.container}>
            <View>
                <BackButton navigation={navigation} text={i18n.t('profile.notification')} />
                {notificationFields.map(({ key, labelKey }) => (
                    <View key={key} style={styles.containerSetting}>
                        <Text style={styles.textSetting}>{i18n.t(labelKey)}</Text>
                        <ToggleSwitch
                            isOn={notificationSettings[key]}
                            onToggle={(value: boolean) => handleToggle(key, value)} />
                    </View>
                ))}
            </View>

            {hasChanges && (
                <ApplyButton
                    onPress={update}
                    isActiveButton={isSubmitting}
                    style={styles.applyButton}
                    text={i18n.t('update')} />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    applyButton: {
        width: '90%',
        marginBottom: 20
    },
    containerSetting: {
        width: '90%',
        justifyContent: 'space-between',
        flexDirection: 'row',
        marginTop: 15,
        marginBottom: 10,
        alignContent: 'center'
    },
    textSetting: {
        ...globalStyles.TextPrimary,
        fontSize: 15
    },
});

export default NotificationScreen;