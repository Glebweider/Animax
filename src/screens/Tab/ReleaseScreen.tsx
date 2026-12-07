import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, Image, Text, TouchableOpacity } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { useIsFocused } from '@react-navigation/native';
import { useApolloClient } from '@apollo/client';

// Components
import MyAnimeListButton from '@Components/buttons/MyAnimeList';
import { BallIndicator } from '@Components/BallIndicator';
import { ReleaseAnimeCard } from '@Components/cards/ReleaseAnime';

// Styles
import globalStyles from '@Styles/index';

// Data
import {
    BACKGROUND_ERROR_404_RELEASE, COLOR_PRIMARY,
    DEFAULT_POSTER, ICON_APP
} from '@Data/constants';

// GraphQl
import { GET_ANIMEPOSTER } from '@GraphQl/getAnimePoster';

// Rest
import useGetCalendarAnime from '@Rest/anime/getCalendarAnime';

// Utils
import { i18n, isCisLocale } from '@Utils/localization';
import { Formatter, getDateArrayForMonth } from '@Utils/functions';

// Interface
import { IDate, IReleaseAnime } from '@Interfaces/ReleaseScreen.interface';


const ReleaseScreen = ({ navigation }) => {
    const client = useApolloClient();

    const [selectedDate, setSelectedDate] = useState<IDate>({ dayOfMonth: '', dayOfWeek: '', dayOfDate: '' });
    const [Animes, setAnimes] = useState<IReleaseAnime[]>([]); // Anime of month
    const [selectedAnimes, setSelectedAnimes] = useState<IReleaseAnime[]>([]); // Anime of select day
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const dateArray = useMemo(() => getDateArrayForMonth(), []);
    const isFocused = useIsFocused();

    const { getCalendarAnime } = useGetCalendarAnime();

    const fetchPosters = useCallback(async (Ids: string[]) => {
        const { data } = await client.query({
            query: GET_ANIMEPOSTER,
            variables: {
                id: String(Ids.join(',')),
            },
        });

        return data?.animes ?? [];
    }, [client]);

    useEffect(() => {
        let cancelled = false;

        const fetchData = async () => {
            try {
                const calendarAnimes = await getCalendarAnime();
                if (cancelled) return;

                setAnimes(Array.isArray(calendarAnimes) ? calendarAnimes : []);

                const today = new Date();
                setSelectedDate((prev) => prev.dayOfDate ? prev : {
                    dayOfMonth: today.getDate().toString(),
                    dayOfWeek: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(today),
                    dayOfDate: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
                });
            } catch (err) {
                console.warn('[ReleaseScreen] Failed to load calendar:', err);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        if (isFocused) {
            setIsLoading(true);
            fetchData();
        }

        return () => {
            cancelled = true;
        };
    }, [isFocused, getCalendarAnime]);

    useEffect(() => {
        let cancelled = false;

        const getAnime = async () => {
            if (!selectedDate?.dayOfDate || !Array.isArray(Animes)) return;

            const animeForDate = Animes.filter((anime) => {
                if (Number(anime?.anime?.score) >= 7 && anime?.next_episode_at) {
                    return anime.next_episode_at.split('T')[0] === selectedDate.dayOfDate;
                }
                return false;
            });

            const idsNotHavePoster: string[] = [];
            for (const item of animeForDate) {
                const image = item.anime?.image?.original;
                if (!image || image.includes('missing')) {
                    idsNotHavePoster.push(String(item.anime.id));
                }
            }

            let updatedList = animeForDate;

            if (idsNotHavePoster.length > 0) {
                try {
                    const newPosters = await fetchPosters(idsNotHavePoster);
                    if (cancelled) return;

                    const posterMap = new Map<string, string>(
                        newPosters
                            .filter((p: any) => p?.poster?.originalUrl)
                            .map((p: any) => [String(p.id), p.poster.originalUrl])
                    );

                    updatedList = animeForDate.map((entry) => {
                        const newUrl = posterMap.get(String(entry.anime.id));
                        if (!newUrl) return entry;
                        return {
                            ...entry,
                            anime: {
                                ...entry.anime,
                                image: {
                                    ...entry.anime.image,
                                    original: newUrl,
                                },
                            },
                        };
                    });
                } catch (err) {
                    console.warn('[ReleaseScreen] Failed to fetch posters:', err);
                }
            }

            if (!cancelled) {
                setSelectedAnimes(updatedList);
            }
        };

        getAnime();

        return () => {
            cancelled = true;
        };
    }, [selectedDate, Animes, fetchPosters]);

    const renderDateItem = useCallback(({ item }: { item: IDate }) => (
        <ReleaseAnimeCard
            isSelected={selectedDate.dayOfDate === item.dayOfDate}
            onPress={setSelectedDate}
            item={item} />
    ), [selectedDate.dayOfDate]);

    const renderAnimeItem = useCallback(({ item }: { item: IReleaseAnime }) => {
        const rawImage = item.anime?.image?.original;
        const imageSource = rawImage
            ? {
                uri: rawImage.startsWith('http')
                    ? rawImage
                    : `${process.env.EXPO_PUBLIC_SHIKIMORI_API_URL}${rawImage}`
            }
            : DEFAULT_POSTER;

        return (
            <View style={{ marginTop: 15 }}>
                <View style={globalStyles.RowCenter}>
                    <View style={styles.animeCardTimeLine} />
                    <Text style={styles.animeCardTimeText}>{Formatter.time(item.next_episode_at)}</Text>
                </View>
                <View style={styles.animeCardContainer}>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('AnimeScreen', { animeId: item.anime.id })}
                        style={styles.animeCardImage}>
                        <Image
                            source={imageSource}
                            style={styles.animeCardImage} />
                    </TouchableOpacity>
                    <View style={styles.animeCardData}>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.animeCardTitle}>
                            {isCisLocale ? item.anime.russian : item.anime.name}
                        </Text>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.animeCardEpisode}>
                            {i18n.t('release.episodes')} {item.next_episode}/{item.anime.episodes ? item.anime.episodes : '?'}
                        </Text>
                        <View style={{ marginTop: 10 }}>
                            <MyAnimeListButton animeId={item.anime.id} />
                        </View>
                    </View>
                </View>
            </View>
        );
    }, [navigation]);

    return (
        <View style={globalStyles.FullScreen}>
            <View style={styles.headerContainer}>
                <View style={styles.header}>
                    <Image source={ICON_APP} style={globalStyles.HeaderScreenIcon} />
                    <Text style={styles.headerText}>{i18n.t('navigation.release')}</Text>
                </View>
                <FlatList
                    data={dateArray}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.dayOfDate}
                    renderItem={renderDateItem} />
            </View>
            <View style={{ width: '90%', height: '75%', justifyContent: 'center', alignItems: 'center' }}>
                {isLoading ? (
                    <BallIndicator color={COLOR_PRIMARY} size={80} count={8} />
                ) :
                    <FlatList
                        data={selectedAnimes}
                        keyExtractor={(item) => String(item.anime.id)}
                        renderItem={renderAnimeItem}
                        ListEmptyComponent={
                            <View style={{ width: '100%', height: '100%', alignItems: 'center' }}>
                                <Image style={{ marginTop: 80 }} source={BACKGROUND_ERROR_404_RELEASE} />
                                <View style={styles.errorTextContainer}>
                                    <Text style={styles.errorTitle}>{i18n.t('release.norelease')}</Text>
                                    <Text style={styles.errorText}>{i18n.t('release.noreleasetext')}</Text>
                                </View>
                            </View>
                        }
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.animesContainer} />
                }
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    animeCardTimeLine: {
        backgroundColor: COLOR_PRIMARY,
        width: 16,
        height: 6,
        marginTop: 2,
        borderRadius: 50
    },
    animeCardTimeText: {
        ...globalStyles.TextPrimary,
        fontSize: 14,
        textAlign: 'center',
        marginLeft: 6
    },
    errorTextContainer: {
        ...globalStyles.Center,
        width: '90%'
    },
    errorTitle: {
        color: COLOR_PRIMARY,
        fontFamily: 'Outfit',
        fontSize: 20,
        marginTop: 20
    },
    errorText: {
        ...globalStyles.TextPrimary,
        fontSize: 14,
        marginTop: 20,
        textAlign: 'center'
    },
    animeCardData: {
        flexDirection: 'column',
        marginLeft: 15,
        width: '55%'
    },
    animeCardTitle: {
        ...globalStyles.TextPrimary,
        fontSize: 13,
        overflow: 'hidden',
        marginTop: 5
    },
    animeCardEpisode: {
        ...globalStyles.TextPrimary,
        fontSize: 11,
        overflow: 'hidden',
        marginTop: 12
    },
    animesContainer: {
        width: '100%',
        flexGrow: 1,
        paddingBottom: 85
    },
    animeCardContainer: {
        width: '100%',
        height: 115,
        marginTop: 9,
        flexDirection: 'row'
    },
    animeCardImage: {
        width: 145,
        height: 115,
        borderRadius: 15
    },
    headerContainer: {
        ...globalStyles.AuthTitleContainer,
        marginTop: 50
    },
    header: {
        ...globalStyles.RowCenter,
        width: '90%',
        height: 60
    },
    headerText: {
        ...globalStyles.TextPrimary,
        fontSize: 18,
        marginLeft: 15
    }
});

export default ReleaseScreen;