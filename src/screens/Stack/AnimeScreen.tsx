import { StatusBar } from 'expo-status-bar';
import globalStyles from '@Styles/index';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, Image, Text, TouchableOpacity, ScrollView, Share, FlatList, Animated, Easing } from 'react-native';
import { useApolloClient } from '@apollo/client';
import { useFocusEffect } from '@react-navigation/native';

// Modal
import RatingModal from '@Modal/RatingModal';

// Components
import AnilibriaPlayer from '@Components/AnilibriaPlayer';
import KodikPlayer from '@Components/KodikPlayer';
import { useAlert } from '@Components/alert/AlertContext';
import { BallIndicator } from '@Components/BallIndicator';
import { AnimeCard, AnimeCardSkeleton } from '@Components/cards/Anime';

// Icons
import ArrowLeftIcon from '@Icons/ArrowLeftIcon';
import SendIcon from '@Icons/SendIcon';
import MyListIcon from '@Icons/MyListIcon';
import StarIcon from '@Icons/StarIcon';
import PlayIcon from '@Icons/PlayIcon';
import ArrowRightIcon from '@Icons/ArrowRightIcon';

// Utils
import { formatAnimeTitle, i18n, isCisLocale } from '@Utils/localization';
import { useUserAnime } from '@Utils/hooks';
import { Formatter } from '@Utils/functions';

// GraphQl
import { GET_ANIME } from '@GraphQl/getAnime';
import { GET_ANIMEBYGENRES } from '@GraphQl/getAnimeByGenres';

// Rest
import useGetAnimeEpisodes from '@Rest/anime/getAnimeEpisodes';
import useGetCommentsCount from '@Rest/comments/getCommentsCount';

//Interface
import { IAnime, IEpisode } from '@Interfaces/AnimeScreen.interface';
import { IRearchAnime } from '@Interfaces/ResearchScreen.interface';

// Data
import { ANIME_RATINGS } from '@Data/animeRatings';
import {
	ANIME_RECOMENDATION_LIMIT, COLOR_BACKGROUND_SECONDARY,
	COLOR_PRIMARY, COLOR_PRIMARY_DARK, COLOR_PRIMARY_LIGHT,
	COLOR_TEXT_PRIMARY, COLOR_TEXT_SECONDARY, DEFAULT_POSTER
} from '@Data/constants';


const INITIAL_ANIME: IAnime = {
	id: '',
	name: '',
	russian: '',
	japanese: '',
	english: '',
	poster: { originalUrl: '' },
	score: 0,
	status: '',
	rating: '',
	createdAt: '',
	description: '',
	genres: [],
	scoresStats: []
};

const AnimeScreen = ({ navigation, route }) => {
	const client = useApolloClient();
	const { showAlert } = useAlert();
	const animeId = route?.params?.animeId;

	const [anime, setAnime] = useState<IAnime>(INITIAL_ANIME);
	const [animeRecomendations, setAnimeRecomendations] = useState<IRearchAnime[]>([]);
	const [episodes, setEpisodes] = useState<IEpisode[]>([]);

	const [selectInfoAnime, setSelectInfoAnime] = useState<string>('MoreLikeThis');

	const [commentsCount, setCommentsCount] = useState<number>(0);
	const [selectedEpisodeId, setSelectedEpisodeId] = useState<number>(1);
	const [tabBarWidth, setTabBarWidth] = useState<number>(346);

	const [isOpenRatingWindow, setOpenRatingWindow] = useState<boolean>(false);
	const [isPlaying, setPlaying] = useState<boolean>(false);
	const [moveLeft, setMoveLeft] = useState<boolean>(true);

	const { isInMyList, toggleAnimeList } = useUserAnime(animeId);
	const { getAnimeEpisodes } = useGetAnimeEpisodes();
	const { getCommentsCount } = useGetCommentsCount();

	const moveValue = useRef(new Animated.Value(0)).current;

	const searchRecomendationAnime = useCallback(async (genres: any[], isCancelled: () => boolean) => {
		if (!genres?.length) return;
		const shuffled = [...genres].sort(() => 0.5 - Math.random());

		const randomGenres = shuffled.slice(0, Math.min(2, genres.length));
		const randomGenreIds = randomGenres.map(g => g.id).join(',');

		try {
			const { data, error } = await client.query({
				query: GET_ANIMEBYGENRES,
				variables: {
					page: 1,
					limit: ANIME_RECOMENDATION_LIMIT,
					genreIds: randomGenreIds,
					excludeIds: String(animeId)
				},
			});

			if (!isCancelled() && data?.animes && !error) {
				setAnimeRecomendations(data.animes);
			}
		} catch (err) {
			console.warn('[AnimeScreen] Failed to load recommendations:', err);
		}
	}, [client, animeId]);

	useEffect(() => {
		let cancelled = false;

		const fetchData = async () => {
			setAnime(INITIAL_ANIME);
			setAnimeRecomendations([]);
			setEpisodes([]);
			setSelectedEpisodeId(1);

			if (!animeId) return;

			try {
				const { data, error } = await client.query({
					query: GET_ANIME,
					variables: {
						id: String(animeId)
					},
				});

				if (cancelled) return;

				const fetchedAnime = data?.animes?.[0];
				if (fetchedAnime && !error) {
					setAnime(fetchedAnime);
					searchRecomendationAnime(fetchedAnime.genres ?? [], () => cancelled);

					const animeName = (fetchedAnime.name || '')
						.toLowerCase()
						.replace(/[^a-z0-9\s]/gi, '')
						.trim()
						.replace(/\s+/g, '-');

					if (!animeName) return;

					const animeEpisodes = await getAnimeEpisodes(animeName);
					if (cancelled) return;

					const eps = animeEpisodes?.episodes;
					if (Array.isArray(eps) && eps.length > 0) {
						setEpisodes(eps);
						setSelectedEpisodeId(eps[0].ordinal);
					} else if (animeEpisodes) {
						showAlert('Error, not found this anime episodes');
						setEpisodes([]);
					}
				}
			} catch (err) {
				if (!cancelled) {
					showAlert(err instanceof Error ? err.message : 'Failed to load anime');
				}
			}
		};

		fetchData();

		return () => {
			cancelled = true;
		};
	}, [animeId, client, getAnimeEpisodes, searchRecomendationAnime, showAlert]);

	const fetchCommentsCount = useCallback(async () => {
		if (!animeId) return;
		const count = await getCommentsCount(animeId);
		if (typeof count === 'number') {
			setCommentsCount(count);
		}
	}, [animeId, getCommentsCount]);

	useFocusEffect(
		useCallback(() => {
			fetchCommentsCount();
		}, [fetchCommentsCount])
	);

	useEffect(() => {
		const animation = Animated.timing(moveValue, {
			toValue: moveLeft ? 0 : tabBarWidth / 2,
			duration: 200,
			easing: Easing.linear,
			useNativeDriver: true,
		});

		animation.start();

		return () => {
			animation.stop();
		};
	}, [moveLeft, moveValue, tabBarWidth]);

	const handleShare = useCallback(async () => {
		const name = formatAnimeTitle(anime);
		const posterUrl = anime?.poster?.originalUrl ?? '';
		const message = `${i18n.t('anime.share') + name}${posterUrl ? `, ${posterUrl}` : ''}`;
		try {
			await Share.share({
				message,
				title: name,
			});
		} catch (error) {
			showAlert(error instanceof Error ? error.message : 'Failed to share');
		}
	}, [anime, showAlert]);

	const currentEpisodeIndex = useMemo(() => {
		const idx = episodes.findIndex(ep => ep.ordinal === selectedEpisodeId);
		return idx >= 0 ? idx : 0;
	}, [episodes, selectedEpisodeId]);

	const handleNextEpisode = useCallback(() => {
		if (currentEpisodeIndex < episodes.length - 1) {
			setSelectedEpisodeId(episodes[currentEpisodeIndex + 1].ordinal);
		}
	}, [currentEpisodeIndex, episodes]);

	const handlePrevEpisode = useCallback(() => {
		if (currentEpisodeIndex > 0) {
			setSelectedEpisodeId(episodes[currentEpisodeIndex - 1].ordinal);
		}
	}, [currentEpisodeIndex, episodes]);

	const renderEpisodeItem = useCallback(({ item }: { item: IEpisode }) => (
		<TouchableOpacity
			onPress={() => setSelectedEpisodeId(item.ordinal)}
			style={[item.ordinal === selectedEpisodeId && styles.selectedEpisode, styles.cardEpisodeContainer]}>
			<Image
				source={item.preview?.optimized?.src ?
					{ uri: `${process.env.EXPO_PUBLIC_ANILIBIRTY_API_URL}/${item.preview.optimized.src}` }
					: DEFAULT_POSTER
				}
				style={styles.cardEpisodeImage} />
			<PlayIcon Color={COLOR_TEXT_PRIMARY} Style={{}} Width={23} Height={23} />
			<Text style={styles.cardEpisodeText}>{i18n.t('anime.episode')} {item.ordinal}</Text>
		</TouchableOpacity>
	), [selectedEpisodeId]);

	const renderRecommendationItem = useCallback(({ item }: { item: IRearchAnime }) => (
		<AnimeCard
			navigation={navigation}
			item={item}
			width={165}
			height={225} />
	), [navigation]);

	const emptyRecommendationsComponent = useMemo(() => (
		<View style={styles.skeletonGrid}>
			{Array.from({ length: 6 }, (_, i) => (
				<AnimeCardSkeleton
					key={i}
					width={165}
					height={225} />
			))}
		</View>
	), []);

	const parsedYear = anime.createdAt ? new Date(anime.createdAt).getFullYear() : null;
	const ratingLabel = ANIME_RATINGS[anime.rating];

	return (
		<ScrollView
			scrollEnabled={!isPlaying}
			contentContainerStyle={[styles.container, isPlaying && { maxHeight: '100%' }]}
			showsVerticalScrollIndicator={false}>
			<StatusBar style='light' />
			<RatingModal
				visible={isOpenRatingWindow}
				setVisible={setOpenRatingWindow}
				anime={anime} />
			<View style={styles.headerContainer}>
				<TouchableOpacity onPress={() => navigation.goBack()}>
					<ArrowLeftIcon Style={globalStyles.HeaderScreenIcon} Color={COLOR_TEXT_PRIMARY} />
				</TouchableOpacity>
			</View>
			<View style={styles.previewAnimeContainer}>
				{anime?.poster?.originalUrl !== '' ? (
					<View style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}>
						<Image
							source={anime?.poster?.originalUrl ? { uri: anime.poster.originalUrl } : DEFAULT_POSTER}
							style={[styles.previewAnimeImage, { position: 'absolute' }]}
							resizeMode="cover"
							blurRadius={15} />
						<View style={styles.darkBackground} />
						<Image
							source={anime?.poster?.originalUrl ? { uri: anime.poster.originalUrl } : DEFAULT_POSTER}
							style={{ width: '60%', height: '90%', zIndex: 3 }}
							resizeMode="contain" />
					</View>
				) : (
					<BallIndicator color={COLOR_PRIMARY_LIGHT} size={70} count={8} />
				)}
			</View>
			<View style={styles.titleContainer}>
				<Text
					numberOfLines={1}
					ellipsizeMode="tail"
					style={styles.titleText}>
					{formatAnimeTitle(anime)}
				</Text>
				<View style={styles.titleContainerButtons}>
					<TouchableOpacity
						onPress={toggleAnimeList}
						style={{ justifyContent: 'center' }}>
						<MyListIcon Style={{}} Color={isInMyList ? COLOR_PRIMARY : COLOR_TEXT_PRIMARY} />
					</TouchableOpacity>
					<TouchableOpacity
						onPress={() => handleShare()}
						style={{ justifyContent: 'center' }}>
						<SendIcon Style={{}} Color={COLOR_TEXT_PRIMARY} />
					</TouchableOpacity>
				</View>
			</View>
			<View style={styles.animeData}>
				<TouchableOpacity
					onPress={() => setOpenRatingWindow(true)}
					style={globalStyles.RowCenter}>
					<StarIcon Style={{}} Color={COLOR_PRIMARY} Width={24} Height={24} />
					<Text style={styles.animeScore}>
						{Number(anime.score).toFixed(1)}
					</Text>
				</TouchableOpacity>
				<ArrowRightIcon Color={COLOR_PRIMARY} Width={22} Height={22} />
				<Text style={styles.animeDate}>
					{parsedYear && !isNaN(parsedYear) ? parsedYear : ''}
				</Text>
				<View style={styles.genresContainer}>
					{anime.genres.length > 0 &&
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							style={styles.genresScrollView}>
							{ratingLabel && (
								<View style={styles.genreContainer}>
									<Text style={styles.genreText}>{ratingLabel}+</Text>
								</View>
							)}
							{anime.genres.map((genre) => (
								<View
									style={styles.genreContainer}
									key={genre.id}>
									<Text style={styles.genreText}>
										{isCisLocale ? genre.russian : genre.name}
									</Text>
								</View>
							))}
						</ScrollView>
					}
				</View>
			</View>
			{anime.description &&
				<View style={styles.animeDescriptionContainer}>
					<Text
						numberOfLines={3}
						ellipsizeMode='tail'
						style={styles.animeDescriptionText}>
						{anime.description.replace(/\[character=\d+](.*?)\[\/character]/g, '$1')
							.replace(/\[anime=\d+](.*?)\[\/anime]/g, '$1')
							.replace(/\[i](.*?)\[\/i]/g, '')}
					</Text>
				</View>
			}
			{!anime.id ? (
				<BallIndicator
					style={{ marginTop: 55, marginBottom: 40 }}
					color={COLOR_PRIMARY_LIGHT}
					size={70}
					count={8} />
			) : episodes.length > 0 ? (
				<>
					<View style={styles.animeEpisodesContainer}>
						<View style={styles.animeEpisodesHeader}>
							<Text style={styles.animeEpisodesText}>{i18n.t('anime.episodes')}</Text>
						</View>
						<FlatList
							data={episodes}
							horizontal
							keyExtractor={(item) => String(item.id)}
							style={{ marginTop: 15 }}
							renderItem={renderEpisodeItem}
							showsHorizontalScrollIndicator={false}
							contentContainerStyle={{ paddingHorizontal: 10 }} />
					</View>
					<AnilibriaPlayer
						animeId={anime.id}
						selectedEpisodeId={setSelectedEpisodeId}
						episode={episodes[currentEpisodeIndex]}
						setPlaying={setPlaying}
						hasNextEpisode={currentEpisodeIndex < episodes.length - 1}
						hasPrevEpisode={currentEpisodeIndex > 0}
						onNextEpisode={handleNextEpisode}
						onPrevEpisode={handlePrevEpisode} />
				</>
			) : (
				<KodikPlayer shikimoriId={anime.id} />
			)}
			<View style={styles.infoContainer}>
				<View style={styles.infoTextContainer}>
					<TouchableOpacity
						onPress={() => {
							setSelectInfoAnime('MoreLikeThis');
							setMoveLeft(true);
						}}
						style={styles.methodContainer}>
						<Text style={selectInfoAnime == 'MoreLikeThis' ? styles.infoTextActive : styles.infoText}>{i18n.t('anime.morelikethis')} ({animeRecomendations.length ? animeRecomendations.length : 0})</Text>
					</TouchableOpacity>
					<TouchableOpacity
						onPress={() => {
							setSelectInfoAnime('Comments');
							setMoveLeft(false);
						}}
						style={styles.methodContainer}>
						<Text style={selectInfoAnime == 'Comments' ? styles.infoTextActive : styles.infoText}>{i18n.t('anime.comments')} ({Formatter.views(commentsCount)})</Text>
					</TouchableOpacity>
				</View>
				<View style={styles.line} onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}>
					<Animated.View style={[styles.lineActive, {
						transform: [{ translateX: moveValue }],
					}]} />
				</View>
			</View>
			<View style={{ width: '94%', height: '100%', marginTop: 20, alignItems: 'center' }}>
				{moveLeft ?
					<View style={styles.animeRecomendationContainer}>
						<FlatList
							data={animeRecomendations}
							scrollEnabled={false}
							keyExtractor={(item) => String(item.id)}
							renderItem={renderRecommendationItem}
							showsVerticalScrollIndicator={false}
							ListEmptyComponent={emptyRecommendationsComponent}
							contentContainerStyle={styles.containerAnimeTop}
							numColumns={2} />
					</View>
					:
					<View style={styles.commentsContainer}>
						<Text style={styles.commentsText}>{Formatter.views(commentsCount)} {i18n.t('anime.comments')}</Text>
						<TouchableOpacity onPress={() => navigation.navigate('CommentsScreen', { animeId: animeId, commentsCount: commentsCount })}>
							<Text style={styles.seeAllComments}>{i18n.t('home.seeall')}</Text>
						</TouchableOpacity>
					</View>
				}
			</View>
		</ScrollView>
	);
};

const styles = StyleSheet.create({
	container: {
		flexGrow: 1,
		alignItems: 'center'
	},
	darkBackground: {
		...globalStyles.FullSize,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
		zIndex: 2,
		position: 'absolute'
	},
	skeletonGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		width: '100%',
		rowGap: 14
	},
	commentsContainer: {
		...globalStyles.RowCenter,
		width: '92%',
		justifyContent: 'space-between',
		marginBottom: 15
	},
	seeAllComments: {
		color: COLOR_PRIMARY_DARK,
		fontSize: 13,
		fontFamily: 'Outfit'
	},
	commentsText: {
		...globalStyles.TextPrimary,
		fontSize: 16
	},
	containerAnimeTop: {
		width: '100%',
		flexGrow: 1,
		marginBottom: 15,
		gap: 12
	},
	animeRecomendationContainer: {
		flexGrow: 1,
		alignItems: 'center'
	},
	infoContainer: {
		width: '90%',
		marginTop: 25
	},
	infoTextContainer: {
		flexDirection: 'row',
		justifyContent: 'center'
	},
	methodContainer: {
		...globalStyles.Center,
		width: '50%'
	},
	infoText: {
		color: COLOR_TEXT_SECONDARY,
		fontSize: 13,
		fontFamily: 'Outfit'
	},
	infoTextActive: {
		color: COLOR_PRIMARY,
		fontSize: 13,
		fontFamily: 'Outfit'
	},
	line: {
		width: '100%',
		backgroundColor: '#35383F',
		height: 3,
		borderRadius: 50,
		marginTop: 12
	},
	lineActive: {
		width: '50%',
		backgroundColor: COLOR_PRIMARY,
		height: 4,
		borderRadius: 50
	},
	cardEpisodeContainer: {
		...globalStyles.ModalPanel,
		width: 150,
		height: 110,
		marginRight: 7,
		marginLeft: 7,
		justifyContent: 'center',
		borderRadius: 10
	},
	selectedEpisode: {
		borderColor: COLOR_PRIMARY,
		borderWidth: 1
	},
	cardEpisodeImage: {
		...globalStyles.FullSize,
		position: 'absolute',
		borderRadius: 10,
		opacity: 0.7
	},
	cardEpisodeText: {
		...globalStyles.TextPrimary,
		fontSize: 11,
		position: 'absolute',
		margin: 10,
		left: 0,
		bottom: 0
	},
	animeEpisodesContainer: {
		width: '100%',
		marginTop: 15,
		alignItems: 'center'
	},
	animeEpisodesHeader: {
		...globalStyles.RowCenter,
		width: '90%',
		justifyContent: 'space-between'
	},
	animeEpisodesText: {
		...globalStyles.TextPrimary,
		fontSize: 16
	},
	animeDescriptionContainer: {
		...globalStyles.Center,
		width: '90%',
		marginTop: 18
	},
	animeDescriptionText: {
		...globalStyles.TextPrimary,
		fontSize: 12,
		width: '100%'
	},
	genresContainer: {
		flex: 1,
		height: 26,
		marginLeft: 10,
		alignItems: 'center'
	},
	genresScrollView: {
		width: '100%',
		height: 26,
		flexGrow: 1,
		paddingRight: 10
	},
	genreContainer: {
		...globalStyles.Center,
		height: 26,
		borderColor: COLOR_PRIMARY,
		borderRadius: 8,
		borderWidth: 1,
		marginLeft: 7,
		paddingRight: 9,
		paddingLeft: 9
	},
	genreText: {
		color: COLOR_PRIMARY,
		fontFamily: 'Outfit',
		fontSize: 8
	},
	animeScore: {
		marginLeft: 7,
		color: COLOR_PRIMARY,
		fontSize: 12,
		fontFamily: 'Outfit'
	},
	animeData: {
		...globalStyles.RowCenter,
		width: '90%',
		marginTop: 20
	},
	animeDate: {
		...globalStyles.TextPrimary,
		marginLeft: 5,
		fontSize: 12
	},
	titleContainer: {
		...globalStyles.RowCenter,
		justifyContent: 'space-between',
		width: '90%',
		height: 34,
		marginTop: 20
	},
	titleText: {
		...globalStyles.TextPrimary,
		fontSize: 17,
		width: '70%'
	},
	titleContainerButtons: {
		justifyContent: 'space-between',
		flexDirection: 'row',
		width: 58
	},
	headerContainer: {
		...globalStyles.RowCenter,
		position: 'absolute',
		width: '90%',
		height: 40,
		zIndex: 999,
		justifyContent: 'space-between',
		marginTop: 60
	},
	previewAnimeContainer: {
		width: '100%',
		height: 300
	},
	previewAnimeImage: {
		...globalStyles.FullSize,
		backgroundColor: COLOR_BACKGROUND_SECONDARY
	}
});

export default AnimeScreen;