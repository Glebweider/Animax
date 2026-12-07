import React, { useCallback, useEffect } from 'react';
import globalStyles from '@Styles/index';
import { StyleSheet, View, Image, Text } from 'react-native';
import { useDispatch } from 'react-redux';
import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';

// Components
import { BallIndicator } from '@Components/BallIndicator';
import { useAlert } from '@Components/alert/AlertContext';

// Data
import { COLOR_PRIMARY_LIGHT, DEFAULT_FONT, ICON_APP } from '@Data/constants';

// Utils
import { existsTokenInStorage } from '@Utils/functions/storage';
import useAuthUserInToken from '@Rest/auth/authUserInToken';

// Redux
import { setUser } from '@Redux/reducers/userReducer';


const PreloaderScreen = ({ navigation }: any) => {
    const dispatch = useDispatch();
    const { showAlert } = useAlert();
    const { authUserInToken } = useAuthUserInToken();
    const [loaded, error] = useFonts({ 'Outfit': DEFAULT_FONT });

    const bootStart = useCallback(async () => {
        try {
            if (!loaded && !error) return;

            if (error) {
                showAlert(`Ошибка при загрузке шрифта: ${error.message}`);
            }

            if (!__DEV__ && Constants.executionEnvironment === 'standalone') {
                try {
                    const update = await Updates.checkForUpdateAsync();
                    if (update.isAvailable) {
                        await Updates.fetchUpdateAsync();
                        await Updates.reloadAsync();
                        return;
                    }
                } catch (updateErr) {
                    console.warn('[Preloader] OTA update check failed:', updateErr);
                }
            }

            if (existsTokenInStorage()) {
                const user = await authUserInToken();

                if (user) {
                    dispatch(setUser(user));
                    navigation.reset({ index: 0, routes: [{ name: 'HomeScreen' }] });
                } else {
                    navigation.reset({ index: 0, routes: [{ name: 'AuthSignIn' }] });
                }
            } else {
                navigation.reset({ index: 0, routes: [{ name: 'AuthWelcome' }] });
            }
        } catch (err: unknown) {
            showAlert(`Ошибка: ${err instanceof Error ? err.message : 'Unknown error'}`);
            navigation.reset({ index: 0, routes: [{ name: 'AuthWelcome' }] });
        }
    }, [dispatch, navigation, loaded, error, showAlert, authUserInToken]);

    useEffect(() => {
        bootStart();
    }, [bootStart]);

    if (!loaded && !error) {
        return null;
    }

    return (
        <View style={globalStyles.FullScreen}>
            <StatusBar style='light' />
            <View style={{ height: '95%' }}>
                <Image source={ICON_APP} style={styles.logo} />
                <View style={styles.loaderIndicatorContainer}>
                    <BallIndicator color={COLOR_PRIMARY_LIGHT} size={90} count={8} />
                </View>
            </View>
            <Text style={styles.updateText}>
                {Updates.updateId}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    logo: {
        width: 160,
        height: 160,
        marginTop: '42%'
    },
    loaderIndicatorContainer: {
        ...globalStyles.Center,
        height: 70,
        marginTop: '60%'
    },
    updateText: {
        marginTop: 5,
        fontSize: 12,
        color: '#666'
    },
});

export default PreloaderScreen;
