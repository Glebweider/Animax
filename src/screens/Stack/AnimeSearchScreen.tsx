import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, TouchableOpacity, Text, Image, TextInput, ScrollView, FlatList } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useApolloClient } from '@apollo/client';

// Styles
import globalStyles from '@Styles/index';

//Icons
import SearchIcon from '@Icons/SearchIcon';
import SortIcon from '@Icons/SortIcon';

// Components
import ArrowLeftIcon from '@Components/icons/ArrowLeftIcon';
import { useAlert } from '@Components/alert/AlertContext';
import { AnimeCard, AnimeCardSkeleton } from '@Components/cards/Anime';

// Data
import {
    BACKGROUND_ERROR_404_SEARCH, COLOR_BACKGROUND_SECONDARY,
    COLOR_PRIMARY, COLOR_TEXT_PRIMARY, COLOR_TEXT_TERTIARY
} from '@Data/constants';

// GraphQl
import { GET_ANIMEBYGENRES } from '@GraphQl/getAnimeByGenres';
import { GET_ANIMEBYSEARCH } from '@GraphQl/getAnimeBySearch';

// Utils
import { i18n } from '@Utils/localization';

// Redux
import { RootState } from '@Redux/store';
import { reset } from '@Redux/reducers/sortReducer';

// Interface
import { IRearchAnime } from '@Interfaces/ResearchScreen.interface';


const AnimeSearchScreen = ({ navigation }) => {
    const dispatch = useDispatch();
    const client = useApolloClient();
    const { showAlert } = useAlert();

    const FilterState = useSelector((state: RootState) => state.sortReducer);
    
    const [animes, setAnimes] = useState<IRearchAnime[]>([]);
    const [textSearch, setTextSearch] = useState<string>('');
    const [activeSearch, setActiveSearch] = useState<string>('');
    const [isErrorSearch, setIsErrorSearch] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [hasMore, setHasMore] = useState<boolean>(true);
    const [page, setPage] = useState<number>(1);
    const isFetchingRef = useRef<boolean>(false);

    const fetchAnimes = useCallback(
        async (newPage: number = 1, search: string = '') => {
            if (isFetchingRef.current) return;
            isFetchingRef.current = true;
            if (newPage === 1) setIsLoading(true);

            try {
                const idArray = FilterState.filter.map(item => item.id);
                const tags = idArray.join(',');
                setIsErrorSearch(false);

                const trimmedSearch = search.trim();
                const query = trimmedSearch ? GET_ANIMEBYSEARCH : GET_ANIMEBYGENRES;
                const variables = trimmedSearch
                    ? { page: newPage, search: trimmedSearch, genreIds: tags }
                    : { page: newPage, limit: 50, genreIds: tags, excludeIds: '' };

                const { data } = await client.query({ query, variables });

                if (data?.animes?.length) {
                    setHasMore(true);
                    setAnimes(prevAnimes => (newPage === 1 ? data.animes : [...prevAnimes, ...data.animes]));
                } else {
                    setHasMore(false);
                    if (newPage === 1) {
                        setAnimes([]);
                        setIsErrorSearch(true);
                    }
                }
            } catch (error) {
                showAlert(error instanceof Error ? error.message : 'Search failed');
                if (newPage === 1) {
                    setIsErrorSearch(true);
                }
            } finally {
                isFetchingRef.current = false;
                if (newPage === 1) setIsLoading(false);
            }
        },
        [FilterState.filter, client, showAlert]
    );

    const handleEndReached = useCallback(() => {
        if (isFetchingRef.current || !hasMore || isLoading) return;
        const newPage = page + 1;
        setPage(newPage);
        fetchAnimes(newPage, activeSearch);
    }, [hasMore, isLoading, page, fetchAnimes, activeSearch]);

    useEffect(() => {
        setPage(1);
        setHasMore(true);
        fetchAnimes(1, activeSearch);
    }, [FilterState.filter, activeSearch, fetchAnimes]);

    const searchAnime = () => {
        const trimmed = textSearch.trim();
        setPage(1);
        setHasMore(true);
        if (trimmed === activeSearch) {
            fetchAnimes(1, trimmed);
        } else {
            setActiveSearch(trimmed);
        }
    };

    const handleBackScreen = () => {
        dispatch(reset());
        navigation.navigate('HomeScreen');
    };

    const renderItem = useCallback(({ item }: { item: IRearchAnime }) => (
        <AnimeCard navigation={navigation} item={item} />
    ), [navigation]);

    const skeletonList = useMemo(() => (
        <View style={styles.skeletonGrid}>
            {Array.from({ length: 6 }, (_, i) => (
                <AnimeCardSkeleton key={i} />
            ))}
        </View>
    ), []);

    return (
        <View style={globalStyles.FullScreen}>
            <View style={styles.buttonsContainer}>
                <TouchableOpacity
                    onPress={handleBackScreen}
                    style={[styles.sortButton, { backgroundColor: COLOR_BACKGROUND_SECONDARY }]}>
                    <ArrowLeftIcon Color={COLOR_TEXT_PRIMARY} Style={{ width: 24, height: 24 }} />
                </TouchableOpacity>
                <View style={styles.searchSection}>
                    <SearchIcon Color={textSearch ? COLOR_TEXT_PRIMARY : COLOR_TEXT_TERTIARY} Style={styles.icon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholderTextColor={COLOR_TEXT_TERTIARY}
                        placeholder={i18n.t('searchanime.search')}
                        keyboardType="default"
                        returnKeyType="search"
                        onSubmitEditing={searchAnime}
                        onChangeText={setTextSearch}
                        value={textSearch} />
                </View>
                <TouchableOpacity
                    onPress={() => navigation.navigate('AnimeSortScreen')}
                    style={styles.sortButton}>
                    <SortIcon Color={COLOR_PRIMARY} Style={{ width: 24, height: 24 }} />
                </TouchableOpacity>
            </View>
            {FilterState.filter.length >= 1 && (
                <View style={styles.filters}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScrollView}>
                        {FilterState.filter.map(tag => (
                            <View style={styles.tag} key={tag.id}>
                                <Text numberOfLines={1} ellipsizeMode="tail" style={styles.tagText}>
                                    {tag.text}
                                </Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}
            <View style={styles.content}>
                {!isErrorSearch ? (
                    <FlatList
                        data={isLoading ? [] : animes}
                        keyExtractor={(item) => String(item.id)}
                        renderItem={renderItem}
                        ListEmptyComponent={isLoading ? skeletonList : null}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.containerAnimeTop}
                        onEndReached={animes.length >= 1 ? handleEndReached : undefined}
                        onEndReachedThreshold={0.1}
                        initialNumToRender={8}
                        windowSize={7}
                        numColumns={2} />
                ) : (
                    <View style={styles.errorContainer}>
                        <Image source={BACKGROUND_ERROR_404_SEARCH} style={styles.errorImage} />
                        <View style={styles.errorTextContainer}>
                            <Text style={styles.errorTitle}>{i18n.t('searchanime.notfound')}</Text>
                            <Text style={styles.errorText}>{i18n.t('searchanime.sorrytext')}</Text>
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
        justifyContent: 'center',
        rowGap: 14
    },
    content: {
        ...globalStyles.AuthTitleContainer,
        flexGrow: 1,
        marginTop: 12
    },
    errorContainer: {
        ...globalStyles.AuthTitleContainer,
        height: '55%',
    },
    errorTextContainer: {
        ...globalStyles.Center,
        width: '90%',
    },
    errorImage: {
        width: 350,
        height: 250
    },
    errorTitle: {
        color: COLOR_PRIMARY,
        fontFamily: 'Outfit',
        fontSize: 17
    },
    errorText: {
        ...globalStyles.TextPrimary,
        fontSize: 13,
        marginTop: 20,
        textAlign: 'center'
    },
    filters: {
        width: '100%',
        borderRadius: 15
    },
    filtersScrollView: {
        width: '100%',
        height: 45,
        flexGrow: 1,
        borderRadius: 10
    },
    tag: {
        ...globalStyles.Center,
        height: 45,
        backgroundColor: COLOR_PRIMARY,
        borderRadius: 50,
        marginLeft: 13,
        paddingRight: 20,
        paddingLeft: 20
    },
    tagText: {
        ...globalStyles.TextPrimary,
        fontSize: 13
    },
    buttonsContainer: {
        ...globalStyles.RowCenter,
        width: '91%',
        justifyContent: 'space-between',
        marginTop: 60,
        marginBottom: 15
    },
    sortButton: {
        ...globalStyles.Center,
        width: 62,
        height: 62,
        backgroundColor: '#162723',
        borderRadius: 15
    },
    searchSection: {
		...globalStyles.Section,
        width: '62%',
        height: 62,
        borderRadius: 15
    },
    searchInput: {
		...globalStyles.Input,
        fontSize: 14
    },
    icon: {
        width: 28,
        height: 28,
        margin: 22
    },
    containerAnimeTop: {
        width: '100%',
        flexGrow: 1,
        paddingBottom: 210,
        marginTop: 15,
        gap: 14
    },
});

export default AnimeSearchScreen;