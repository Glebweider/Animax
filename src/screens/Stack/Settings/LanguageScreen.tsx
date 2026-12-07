import { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import globalStyles from '@Styles/index';
import * as Updates from 'expo-updates';

// Components
import BackButton from '@Components/buttons/Back';
import { useAlert } from '@Components/alert/AlertContext';

// Data
import { COLOR_PRIMARY } from '@Data/constants';
import { languageNames, translations } from '@Data/localizations';

// Utils
import { i18n, setAppLocale } from '@Utils/localization';
import { saveLocalizationToStorage } from '@Utils/functions';


const LanguageScreen = ({ navigation }: any) => {
    const languageOptions = Object.keys(translations);
    const { showAlert } = useAlert();
    const [selectedLang, setSelectedLang] = useState<string>(i18n.locale);

    const handleChangeLanguage = async (lang: string) => {
        try {
            saveLocalizationToStorage(lang);
            setAppLocale(lang);
            setSelectedLang(lang);
            await Updates.reloadAsync();
        } catch (error: unknown) {
            showAlert(error instanceof Error ? error.message : String(error));
        }
    };

    return (
        <View style={styles.container}>
            <BackButton navigation={navigation} text={i18n.t('profile.language')} />
            <Text style={styles.cautionLangText}>{i18n.t('caution_lang')}</Text>
            {languageOptions.map((lang) => (
                <TouchableOpacity
                    key={lang}
                    onPress={() => handleChangeLanguage(lang)}
                    style={styles.languageContainer} >
                    <Text style={styles.languageText}>{languageNames[lang] || lang.toUpperCase()}</Text>
                    <View style={styles.buttonSelect}>
                        {selectedLang === lang && (
                            <View style={styles.buttonSelected} />
                        )}
                    </View>
                </TouchableOpacity>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        alignItems: 'center'
    },
    cautionLangText: {
        color: COLOR_PRIMARY,
        fontSize: 18,
        fontFamily: 'Outfit',
        marginHorizontal: 20,
        marginBottom: 15
    },
    languageContainer: {
        ...globalStyles.RowCenter,
        width: "90%",
        height: 65,
        marginTop: 15,
        justifyContent: 'space-between',
        backgroundColor: '#2D3036',
        borderRadius: 10
    },
    languageText: {
        ...globalStyles.TextPrimary,
        fontSize: 18,
        marginLeft: 20
    },
    buttonSelect: {
        ...globalStyles.Center,
        width: 21,
        height: 21,
        borderRadius: 50,
        borderColor: COLOR_PRIMARY,
        borderWidth: 3,
        marginRight: 20
    },
    buttonSelected: {
        width: 11,
        height: 11,
        borderRadius: 40,
        backgroundColor: COLOR_PRIMARY
    },
});

export default LanguageScreen;