import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, Image, Text, TouchableOpacity } from 'react-native';
import { FlatList, ScrollView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { BarChart } from "react-native-gifted-charts";
import { useApolloClient, useQuery } from '@apollo/client';
import { useDispatch, useSelector } from 'react-redux';

// Components
import CrownIcon from '@Components/icons/CrownIcon';
import SettingsIcon from '@Components/icons/SettingsIcon';
import { AnimeCard, AnimeCardSkeleton } from '@Components/cards/Anime';

// Styles
import globalStyles from '@Styles/index';

// Data
import {
    COLOR_PRIMARY, COLOR_TEXT_PRIMARY, DEFAULT_AVATAR,
    ICON_APP, PROFILE_CHUNK_SIZE, PROFILE_FAVORITE_LIMIT
} from '@Data/constants';

// Utils
import { i18n, isCisLocale } from '@Utils/localization';
import { GET_ANIMESANALYTICS, GET_GENRES } from '@Utils/api/graphql';
import { CacheMyFavoriteGenresService, ICachedMyFavoriteGenres } from '@Utils/services/MyFavoriteGenresCache';

// GraphQl
import { GET_ANIMES } from '@GraphQl/getAnimes';

// Rest
import useGetUserProfile from '@Rest/user/getUserProfile';

// Redux
import { RootState } from '@Redux/store';
import { addFilter } from '@Redux/reducers/sortReducer';

// Interface
import { IInterests, IMyFavoriteGenre, IUserProfile } from '@Interfaces/ProfileScreen.interface';


const ProfileScreen = ({ navigation, route }) => {
    const uuid = useSelector((state: RootState) => state.userReducer.uuid);
    const userId = route?.params?.userId || uuid;
    const isOwnProfile = uuid === userId;
    const client = useApolloClient();
    const dispatch = useDispatch();

    const [isLoading, setLoading] = useState<boolean>(true);

    const [topGenres, setTopGenres] = useState<IMyFavoriteGenre[]>([]);
    const [user, setUser] = useState<IUserProfile>({
        uuid: "",
        interestsIds: [],
        interests: [],
        animelist: [],
        premium: false,
        description: "",
        profile: {
            avatar: "",
            nickname: "",
        },
        animestats: {
            counterWatchedAnime: 0,
            timeSpentWatchingAnime: 0,
            achievementsCountWatchedAnime: 0,
        }
    });

    const { getUserProfile } = useGetUserProfile();
    const { data: genresData } = useQuery(GET_GENRES);

    const genreMap = useMemo(() => {
        if (!genresData?.genres) return null;

        return new Map(genresData.genres.map((g) => [String(g.id), g]));
    }, [genresData]);

    const handleClickFavoriteGenre = useCallback((data: IMyFavoriteGenre) => {
        dispatch(addFilter({ id: String(data.id), text: data.label }));
        navigation.navigate('AnimeSearchScreen');
    }, [dispatch, navigation]);

    useEffect(() => {
        let cancelled = false;

        const fetchData = async () => {
            if (!userId || !genreMap) return;
            setLoading(true);

            try {
                const userData = await getUserProfile(userId);
                if (cancelled || !userData) return;

                const enrichedInterests = (userData.interests ?? [])
                    .map((id) => genreMap.get(String(id)))
                    .filter((g): g is IInterests => Boolean(g));

                setUser({
                    ...userData,
                    interestsIds: userData.interests ?? [],
                    interests: enrichedInterests,
                    animelist: [],
                });

                let animeList: string[] = userData.animelist ?? [];

                // ===== Get Favorite Animes =====
                if (animeList.length > 0) {
                    const { data } = await client.query({
                        query: GET_ANIMES,
                        variables: {
                            ids: animeList.join(","),
                            limit: Number(PROFILE_FAVORITE_LIMIT),
                            page: 1
                        }
                    });

                    if (!cancelled && data?.animes) {
                        setUser((prev) => ({ ...prev, animelist: data.animes }));
                    }
                }

                // ===== Get Favorite Genres =====
                let allAnimes: any[] = [];
                let localCache: ICachedMyFavoriteGenres[] | null = null;

                if (uuid === userId) {
                    localCache = await CacheMyFavoriteGenresService.getList();
                    if (localCache) {
                        const liveIdsSet = new Set(animeList);
                        const updatedCache = localCache.filter(cachedAnime => liveIdsSet.has(cachedAnime.id));
                        allAnimes = updatedCache;

                        const idsSet = new Set(localCache.map(obj => obj.id));
                        animeList = animeList.filter(animeId => !idsSet.has(animeId));
                    }
                }

                const chunks = Array.from(
                    { length: Math.ceil(animeList.length / PROFILE_CHUNK_SIZE) },
                    (_, index) => animeList.slice(index * PROFILE_CHUNK_SIZE, index * PROFILE_CHUNK_SIZE + PROFILE_CHUNK_SIZE)
                );

                for (const ids of chunks) {
                    if (cancelled) return;
                    try {
                        const dataAnalytics = await client.query({
                            query: GET_ANIMESANALYTICS,
                            variables: {
                                ids: ids.join(","),
                                page: 1,
                            },
                            fetchPolicy: "no-cache",
                        });

                        const animes = dataAnalytics.data?.animes ?? [];
                        allAnimes.push(...animes);
                    } catch {
                        break;
                    }
                }

                if (cancelled) return;

                const map = new Map<string, { id: string; count: number }>();
                const cache: ICachedMyFavoriteGenres[] = [];

                for (const anime of allAnimes) {
                    for (const genre of anime.genres || []) {
                        const key = isCisLocale ? genre.russian : genre.name;
                        if (!key) continue;

                        const current = map.get(key);
                        if (current) {
                            current.count += 1;
                        } else {
                            map.set(key, { id: String(genre.id), count: 1 });
                        }
                    }

                    if (anime.id && anime.genres) {
                        const animeGenres = anime.genres.map((genre: any) => ({
                            id: String(genre.id),
                            russian: genre.russian,
                            name: genre.name
                        }));

                        cache.push({
                            id: String(anime.id),
                            genres: animeGenres,
                        });
                    }
                }

                const result = [...map.entries()]
                    .sort((a, b) => b[1].count - a[1].count)
                    .slice(0, 5)
                    .map(([label, dataObj]) => {
                        const item: IMyFavoriteGenre = {
                            id: dataObj.id,
                            label: label,
                            value: dataObj.count
                        };
                        item.onPress = () => handleClickFavoriteGenre(item);

                        return item;
                    });

                setTopGenres(result);

                if (uuid === userId && (animeList.length !== 0 || (localCache?.length ?? 0) > allAnimes.length)) {
                    await CacheMyFavoriteGenresService.saveList(cache);
                }
            } catch (err) {
                console.warn('[ProfileScreen] Failed to load profile:', err);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchData();

        return () => {
            cancelled = true;
        };
    }, [genreMap, userId, uuid, client, handleClickFavoriteGenre]);

    const renderAnimeItem = useCallback(({ item }: { item: any }) => (
        <AnimeCard navigation={navigation}
            item={item}
            width={130}
            height={175} />
    ), [navigation]);

    const emptyAnimeListComponent = useMemo(() => {
        if (!isLoading) return null;
        return (
            <>
                {Array.from({ length: 10 }, (_, i) => (
                    <AnimeCardSkeleton key={i}
                        width={130}
                        height={175} />
                ))}
            </>
        );
    }, [isLoading]);

    return (
        <ScrollView
            style={globalStyles.FullSize}
            contentContainerStyle={{ alignItems: 'center', paddingBottom: 70 }}
            showsVerticalScrollIndicator={false}>
            <StatusBar style='light' />
            <View style={styles.headerContainer}>
                <View style={{ flexDirection: 'row' }}>
                    <Image source={ICON_APP} style={globalStyles.HeaderScreenIcon} />
                    <Text style={styles.headerText}>{i18n.t('navigation.profile')}</Text>
                </View>
                {isOwnProfile && (
                    <TouchableOpacity onPress={() => navigation.navigate('SettingsScreen')}>
                        <SettingsIcon Color={COLOR_TEXT_PRIMARY} Style={{}} />
                    </TouchableOpacity>
                )}
            </View>
            <View style={styles.profileContainer}>
                <View style={styles.avatarContainer}>
                    <Image
                        source={!isLoading && user.profile?.avatar ? { uri: user.profile.avatar } : DEFAULT_AVATAR}
                        style={styles.avatarImage} />
                </View>
                <View style={styles.profileUserData}>
                    <View style={{ flexDirection: 'row' }}>
                        {user.premium && <CrownIcon Width={34} Height={34} Color={COLOR_PRIMARY} />}
                        <Text style={styles.profileUsername}>{!isLoading && user.profile.nickname}</Text>
                    </View>
                    <Text style={styles.profileDescription}>{!isLoading && user.description}</Text>
                    <View style={styles.genresContainer}>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.genresScrollView}>
                            {/* Get Genres by Id */}
                            {!isLoading && user.interests.map((genre) => (
                                <View
                                    style={styles.genreContainer}
                                    key={genre.id}>
                                    <Text style={styles.genreText}>{isCisLocale ? genre.russian : genre.name}</Text>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </View>
            {/* <View style={styles.statsContainer}>
                <View style={styles.statContainer}>
                    <Text style={styles.statTitleText}>Просмотренно аниме</Text>
                    <Text style={styles.statDataText}>{isLoading && user.animestats.counterWatchedAnime}</Text>
                </View>
                <View style={styles.statContainer}>
                    <Text style={styles.statTitleText}>Просмотренно</Text>
                    <Text style={styles.statDataText}>{isLoading && user.animestats.achievementsCountWatchedAnime}</Text>
                </View>
                <View style={styles.statContainer}>
                    <Text style={styles.statTitleText}>Время проведённое за просмотром</Text>
                    <Text style={styles.statDataTimeText}>{isLoading && formattedTime(user.animestats.timeSpentWatchingAnime)}</Text>
                </View>
            </View> */}
            <Text style={styles.favoriteAnimelistText}>{i18n.t('profile.favoriteanime')}</Text>
            <FlatList
                data={user.animelist}
                horizontal
                nestedScrollEnabled={true}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderAnimeItem}
                ListEmptyComponent={emptyAnimeListComponent}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 5, height: '100%', marginTop: 9 }} />
            <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>{i18n.t('profile.favoritegenres')}</Text>
                {!isLoading && topGenres.length > 0 &&
                    <BarChart data={topGenres}
                        barWidth={48}
                        spacing={20}
                        maxValue={Math.max(...topGenres.map(item => item.value)) + 5}
                        noOfSections={6}
                        barBorderRadius={6}
                        yAxisThickness={0}
                        xAxisThickness={0}
                        initialSpacing={0}
                        endSpacing={0}
                        xAxisLabelTextStyle={{color: COLOR_PRIMARY,fontSize: 8,fontFamily: 'Outfit'}}
                        topLabelTextStyle={{color: COLOR_TEXT_PRIMARY,fontSize: 14,fontFamily: 'Outfit'}}
                        hideYAxisText
                        hideRules
                        isAnimated
                        showValuesAsTopLabel
                        animationDuration={900}
                        frontColor="#20aa50dc"
                        height={250} />
                }
            </View>
        </ScrollView>
    );
};


const styles = StyleSheet.create({
    chartContainer: {
        width: '94%',
        alignSelf: 'center',
        borderRadius: 16,
        paddingVertical: 16,
        paddingHorizontal: 12,
        alignItems: 'center'
    },
    chartTitle: {
        ...globalStyles.TextPrimary,
        fontSize: 18,
        alignSelf: 'flex-start',
        marginBottom: 8
    },
    statsContainer: {
        marginTop: 22,
        height: '15%',
        width: '98%',
        flexDirection: 'row',
        justifyContent: 'space-evenly'
    },
    statContainer: {
        width: '30%',
        height: 120,
        borderColor: COLOR_PRIMARY,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    statTitleText: {
        ...globalStyles.TextPrimary,
        fontSize: 10,
        marginTop: 10
    },
    statDataText: {
        color: COLOR_PRIMARY,
        fontFamily: 'Outfit',
        fontSize: 24,
        marginBottom: 10
    },
    favoriteAnimelistText: {
        width: '90%',
        color: COLOR_TEXT_PRIMARY,
        marginTop: 15,
        fontSize: 18
    },
    genresContainer: {
        width: '100%',
        height: 30,
        marginTop: 8,
        marginLeft: -3,
        alignItems: 'flex-start'
    },
    genresScrollView: {
        width: '70%',
        height: 26,
        paddingRight: 10
    },
    genreContainer: {
        ...globalStyles.Center,
        height: 26,
        borderColor: COLOR_PRIMARY,
        borderRadius: 8,
        borderWidth: 1,
        marginLeft: 7,
        paddingHorizontal: 7
    },
    genreText: {
        color: COLOR_PRIMARY,
        fontFamily: 'Outfit',
        fontSize: 8
    },
    profileDescription: {
        ...globalStyles.TextPrimary,
        fontSize: 11,
        marginLeft: 6,
        width: '62%'
    },
    profileContainer: {
        width: '90%',
        height: 100,
        flexDirection: 'row',
        marginTop: 25
    },
    profileUserData: {
        ...globalStyles.FullSize,
        marginLeft: 12
    },
    profileUsername: {
        ...globalStyles.TextPrimary,
        fontSize: 18,
        marginLeft: 6,
        marginTop: 4
    },
    avatarImage: {
        width: 100,
        height: 100,
        backgroundColor: '#464648',
        borderRadius: 450,
        overflow: 'hidden'
    },
    avatarContainer: {
        alignItems: 'center'
    },
    headerContainer: {
        ...globalStyles.RowCenter,
        width: '90%',
        justifyContent: 'space-between',
        height: 60,
        marginTop: 50
    },
    headerText: {
        ...globalStyles.TextPrimary,
        fontSize: 18,
        marginLeft: 15
    }
});

export default ProfileScreen;