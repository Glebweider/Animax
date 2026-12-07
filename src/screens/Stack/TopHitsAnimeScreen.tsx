import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, FlatList } from 'react-native';
import { useApolloClient, useQuery } from '@apollo/client';

// Components
import BackButton from '@Components/buttons/Back';
import { useAlert } from '@Components/alert/AlertContext';
import { BallIndicator } from '@Components/BallIndicator';
import RecomendationAnimeCard from '@Components/cards/RecomendationAnime';

// GraphQl
import { GET_TOPHITSANIME } from '@GraphQl/getTopHitsAnimes';

// Utils
import { i18n } from '@Utils/localization';

// Data
import { COLOR_PRIMARY, TOPHITS_CHUNK_SIZE } from '@Data/constants';

// Interface
import { ITopHitsAnime } from '@Interfaces/TopHitsScreen.interface';


const TopHitsAnimeScreen = ({ navigation }: any) => {
    const client = useApolloClient();
    const { showAlert } = useAlert();

    const [animes, setAnimes] = useState<ITopHitsAnime[]>([]);
    const [page, setPage] = useState<number>(1);
    const [hasMore, setHasMore] = useState<boolean>(true);
    const isFetchingMoreRef = useRef<boolean>(false);

    const { data, loading } = useQuery(GET_TOPHITSANIME, {
        variables: { page: 1, limit: TOPHITS_CHUNK_SIZE, order: 'ranked' }
    });

    useEffect(() => {
        if (data?.animes) {
            setAnimes(data.animes);
            setHasMore(data.animes.length >= TOPHITS_CHUNK_SIZE);
        }
    }, [data]);

    useEffect(() => {
        if (page === 1) return;

        let cancelled = false;
        isFetchingMoreRef.current = true;

        (async () => {
            try {
                const { data: nextData } = await client.query({
                    query: GET_TOPHITSANIME,
                    variables: { page, limit: TOPHITS_CHUNK_SIZE, order: 'ranked' },
                });
                if (cancelled) return;

                const nextAnimes: ITopHitsAnime[] = nextData?.animes ?? [];
                if (nextAnimes.length === 0) {
                    setHasMore(false);
                } else {
                    setAnimes(prev => {
                        const existingIds = new Set(prev.map(a => String(a.id)));
                        const uniqueNext = nextAnimes.filter(a => !existingIds.has(String(a.id)));
                        return [...prev, ...uniqueNext];
                    });
                    if (nextAnimes.length < TOPHITS_CHUNK_SIZE) {
                        setHasMore(false);
                    }
                }
            } catch (e) {
                if (!cancelled) {
                    showAlert(e instanceof Error ? e.message : 'Failed to load top hits');
                }
            } finally {
                isFetchingMoreRef.current = false;
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [page, client, showAlert]);

    const handleEndReached = useCallback(() => {
        if (isFetchingMoreRef.current || !hasMore) return;
        setPage(p => p + 1);
    }, [hasMore]);

    const renderItem = useCallback(({ item }: { item: ITopHitsAnime }) => (
        <RecomendationAnimeCard item={item} navigation={navigation} />
    ), [navigation]);

    return (
        <View style={styles.container}>
            <BackButton navigation={navigation} text={i18n.t('home.tophitsanime')} />
            <View style={styles.wrapper}>
                {loading && animes.length === 0 ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <BallIndicator color={COLOR_PRIMARY} size={70} count={8} />
                    </View>
                ) : animes.length > 0 && (
                    <FlatList
                        data={animes}
                        keyExtractor={item => String(item.id)}
                        renderItem={renderItem}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.containerAnimes}
                        onEndReached={handleEndReached}
                        onEndReachedThreshold={0.1} />
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center'
    },
    wrapper: {
        width: '90%',
        height: '87%',
        alignItems: 'center'
    },
    containerAnimes: {
        flexGrow: 1,
        width: '100%',
        paddingBottom: 10
    },
});

export default TopHitsAnimeScreen;