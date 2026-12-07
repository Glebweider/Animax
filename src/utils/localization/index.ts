import * as Localization from 'expo-localization'
import { I18n } from 'i18n-js'

// Utils
import { getLocalizationFromStorage, saveLocalizationToStorage } from '@Utils/functions';

// Data
import { translations } from '@Data/localizations';


interface LocaleData {
    languageCode: string | null;
    currencySymbol: string | null;
}

interface AnimeNames {
    name: string;
    russian?: string;
    japanese?: string;
    english?: string;
}

export let i18n = new I18n(translations);
i18n.defaultLocale = 'en';
i18n.enableFallback = true;

export let isCisLocale = false;

export const setAppLocale = (language: string) => {
    i18n.locale = language;
    isCisLocale = language === 'ru' || language === 'uk';
};

const initAppLanguage = () => {
    const language = getLocalizationFromStorage();

    if (language) {
        setAppLocale(language);
    } else {
        const deviceLang = Localization.getLocales()[0]?.languageCode ?? 'en';
        setAppLocale(deviceLang);
        saveLocalizationToStorage(deviceLang);
    }
};
initAppLanguage();

export const getLocaleData = (): LocaleData => {
    const firstLocale = Localization.getLocales()[0];
    return {
        languageCode: firstLocale?.languageCode ?? 'en',
        currencySymbol: firstLocale?.currencySymbol ?? '$',
    };
};

export const formatAnimeTitle = (names: AnimeNames): string => {
    const mapper: Record<string, keyof AnimeNames> = {
        ru: 'russian',
        uk: 'russian',
        en: 'english',
        ja: 'japanese'
    };

    const targetKey = mapper[i18n.locale];

    return (targetKey ? names[targetKey] : undefined) || names.name;
};