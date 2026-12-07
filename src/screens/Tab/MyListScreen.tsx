import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View, Image, Text, FlatList } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useApolloClient } from '@apollo/client';

// Components
import { BallIndicator } from '@Components/BallIndicator';
import { AnimeCard, AnimeCardSkeleton } from '@Components/cards/Anime';

// Styles
import globalStyles from '@Styles/index';

// Data
import {
    BACKGROUND_ERROR_404_MYLIST, COLOR_PRIMARY,
    ICON_APP, MYLIST_CHUNK_SIZE
} from '@Data/constants';

// Utils
import { i18n } from '@Utils/localization';

// Interface 
import { IAnimeSmall } from '@Interfaces/ProfileScreen.interface';

// Rest
import useGetAnimeListUser from '@Rest/anime/getAnimeListUser';

// GraphQl
import { GET_ANIMES } from '@GraphQl/getAnimes';


const MyListScreen = ({ navigation }) => {
    const client = useApolloClient();
    const [userAnimeListId, setUserAnimeListId] = useState<string[]>([]);
    const [userAnimeList, setUserAnimeList] = useState<IAnimeSmall[]>([]);

    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isFetchingMore, setIsFetchingMore] = useState<boolean>(false);

    const [page, setPage] = useState<number>(1);

    const { getAnimeListUser } = useGetAnimeListUser();


    const fetchAnimes = useCallback(
        async (ids: string[], pageToFetch: number) => {
            const paginatedIds = ids.slice((pageToFetch - 1) * MYLIST_CHUNK_SIZE, pageToFetch * MYLIST_CHUNK_SIZE);
            if (paginatedIds.length === 0) return;

            const { data } = await client.query({
                query: GET_ANIMES,
                variables: {
                    ids: paginatedIds.join(","),
                    limit: Number(MYLIST_CHUNK_SIZE),
                    page: 1
                },
            });

            if (data?.animes?.length) {
                setUserAnimeList(prev => pageToFetch === 1 ? data.animes : [...prev, ...data.animes]);
            }
        },
        [client]
    );

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const ids = (await getAnimeListUser()) ?? [];

            setUserAnimeListId(ids);
            setPage(1);
            setUserAnimeList([]);

            if (ids.length > 0) {
                await fetchAnimes(ids, 1);
            }
        } catch (err) {
            console.warn('[MyListScreen] Failed to load list:', err);
        } finally {
            setIsLoading(false);
        }
    }, [fetchAnimes, getAnimeListUser]);

    const handleEndReached = useCallback(async () => {
        if (isFetchingMore) return;
        if (userAnimeList.length >= userAnimeListId.length) return;

        setIsFetchingMore(true);
        try {
            const newPage = page + 1;
            setPage(newPage);
            await fetchAnimes(userAnimeListId, newPage);
        } catch (err) {
            console.warn('[MyListScreen] Failed to load next page:', err);
        } finally {
            setIsFetchingMore(false);
        }
    }, [isFetchingMore, userAnimeList.length, userAnimeListId, page, fetchAnimes]);

    useFocusEffect(
        useCallback(() => {
            fetchData();
        }, [fetchData])
    );

    const renderItem = useCallback(({ item }: { item: IAnimeSmall }) => (
        <AnimeCard
            navigation={navigation}
            item={item}
            width={172}
            height={232} />
    ), [navigation]);

    const listEmptyComponent = useMemo(() => (
        <View style={styles.skeletonGrid}>
            {Array.from({ length: MYLIST_CHUNK_SIZE }, (_, i) => (
                <AnimeCardSkeleton key={i}
                    width={172}
                    height={232} />
            ))}
        </View>
    ), []);

    return (
        <View style={globalStyles.FullScreen}>
            <StatusBar style='light' />
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Image source={ICON_APP} style={globalStyles.HeaderScreenIcon} />
                    <Text style={styles.headerText}>{i18n.t('navigation.mylist')}</Text>
                </View>
            </View>
            <View style={{ width: '100%', flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
                {isLoading ? (
                    <BallIndicator color={COLOR_PRIMARY} size={80} count={8} />
                ) : (
                    userAnimeListId?.length >= 1 ?
                        <FlatList
                            data={userAnimeList}
                            keyExtractor={(item) => String(item.id)}
                            renderItem={renderItem}
                            ListEmptyComponent={listEmptyComponent}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.containerAnimeTop}
                            onEndReached={handleEndReached}
                            onEndReachedThreshold={0.2}
                            numColumns={2} />
                        :
                        <View style={{ width: '100%', height: '100%', alignItems: 'center' }}>
                            <Image style={{ marginTop: 80 }} source={BACKGROUND_ERROR_404_MYLIST} />
                            <View style={styles.errorTextContainer}>
                                <Text style={styles.errorTitle}>{i18n.t('mylist.listempty')}</Text>
                                <Text style={styles.errorText}>{i18n.t('mylist.emptytext')}</Text>
                            </View>
                        </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    skeletonGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        width: '100%',
        rowGap: 14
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
        width: '90%',
        fontSize: 14,
        marginTop: 20,
        textAlign: 'center'
    },
    containerAnimeTop: {
        flexGrow: 1,
        paddingBottom: 200,
        gap: 14
    },
    header: {
        ...globalStyles.RowCenter,
        width: '90%',
        justifyContent: 'space-between',
        height: 60,
        marginTop: 50
    },
    headerLeft: {
        flexDirection: 'row'
    },
    headerText: {
        ...globalStyles.TextPrimary,
        fontSize: 18,
        marginLeft: 15
    }
});

export default MyListScreen;