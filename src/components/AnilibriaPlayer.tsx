import React, { useCallback, useEffect, useRef, useState } from 'react';
import globalStyles from '@Styles/index';
import { StyleSheet, TouchableOpacity, View, Dimensions, StatusBar, Text, BackHandler, Platform } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import Slider from '@react-native-community/slider';
import * as ScreenOrientation from 'expo-screen-orientation';
import { NavigationBar } from 'expo-navigation-bar';
import { useEvent, useEventListener } from 'expo';

// Icons
import PlayVideoPlayerIcon from '@Icons/videoplayer/PlayVideoPlayerIcon';
import PauseVideoPlayerIcon from '@Icons/videoplayer/PauseVideoPlayerIcon';
import MinimizeVideoPlayerIcon from '@Icons/videoplayer/MinimizeVideoPlayerIcon';
import ExpendVideoPlayerIcon from '@Icons/videoplayer/ExpendVideoPlayerIcon';
import BackwardStepVideoPlayerIcon from '@Icons/videoplayer/BackwardStepVideoPlayerIcon';
import ForwardStepVideoPlayerIcon from '@Icons/videoplayer/ForwardStepVideoPlayerIcon';
import RewindBackVideoPlayerIcon from '@Icons/videoplayer/RewindBackVideoPlayerIcon';
import RewindForwVideoPlayerIcon from '@Icons/videoplayer/RewindForwPlayerIcon';
import AutoVolumeVideoPlayerIcon from '@Icons/videoplayer/AutoVolumeVideoPlayerIcon';
import ArrowLeftIcon from '@Icons/ArrowLeftIcon';
import SettingsIcon from '@Icons/SettingsIcon';

// Interface
import { IEpisode } from '@Interfaces/AnimeScreen.interface';

// Utils
import { i18n } from '@Utils/localization';
import {
	Formatter, getAnimeProgressById, getAnimeVolumeToStorage, IAnimeProgress, 
	saveAnimeProgressToStorage, saveAnimeVolumeToStorage
} from '@Utils/functions';


// Modals
import QualityEpisodeModal from './modals/QualityEpisodeModal';

// Data
import { COLOR_PRIMARY, COLOR_TEXT_PRIMARY } from '@Data/constants';


interface AnilibriaPlayerProps {
	animeId: string;
	episode: IEpisode;
	setPlaying: (bool: boolean) => void;
	hasNextEpisode: boolean;
	hasPrevEpisode: boolean;
	onNextEpisode: () => void;
	onPrevEpisode: () => void;
	selectedEpisodeId: React.Dispatch<React.SetStateAction<number>>;
};

const AnilibriaPlayer: React.FC<AnilibriaPlayerProps> = ({
	animeId,
	episode,
	setPlaying,
	hasNextEpisode,
	hasPrevEpisode,
	onNextEpisode,
	onPrevEpisode,
	selectedEpisodeId
}) => {
	const [qualityEpisode, setQualityEpisode] = useState<'hls_480' | 'hls_720' | 'hls_1080'>('hls_480');
	const [save, setSave] = useState<IAnimeProgress | null>(null);

	const [isOpenModalQuality, setIsOpenModalQuality] = useState<boolean>(false);
	const [controlsVisible, setControlsVisible] = useState<boolean>(true);
	const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
	const [isPlaying, setIsPlaying] = useState<boolean>(false);

	const [screenWidth, setScreenWidth] = useState<number>(Dimensions.get('window').width);
	const [screenHeight, setScreenHeight] = useState<number>(Dimensions.get('window').height);
	const [position, setPosition] = useState<number>(0);
	const [volume, setVolume] = useState<number>(() => getAnimeVolumeToStorage() ?? 100);

	const positionRef = useRef<number>(0);
	const prevVolumeRef = useRef<number>(volume > 0 ? volume : 100);
	const animeIdRef = useRef<string>(animeId);
	const episodeOrdinalRef = useRef<number>(episode?.ordinal ?? 1);
	const isFullScreenRef = useRef<boolean>(false);
	const lastEpisodeIdRef = useRef<number | undefined>(episode?.ordinal);
	const pendingResumeTimeRef = useRef<number | null>(null);

	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const volumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const intervalSaveRef = useRef<ReturnType<typeof setInterval> | null>(null);

	animeIdRef.current = animeId;
	episodeOrdinalRef.current = episode?.ordinal ?? 1;
	isFullScreenRef.current = isFullScreen;

	const player = useVideoPlayer(null, p => {
		p.volume = volume / 100;
		p.loop = false;
		p.timeUpdateEventInterval = 0.25;
	});

	const sourceLoad = useEvent(player, 'sourceLoad', { videoSource: '', duration: 0, availableVideoTracks: [], availableSubtitleTracks: [], availableAudioTracks: [] });
	const duration = (sourceLoad.duration || 0) * 1000;

	useEventListener(player, 'timeUpdate', (event) => {
		if (player.playing) {
			const currentMs = event.currentTime * 1000;
			positionRef.current = currentMs;
			setPosition(currentMs);
		}
	});

	useEventListener(player, 'playingChange', (event) => {
		setIsPlaying(event.isPlaying);
	});

	useEffect(() => {
		setSave(getAnimeProgressById(animeId));
	}, [animeId]);

	const setSaveTime = useCallback((value: number) => {
		player.currentTime = value / 1000;
		positionRef.current = value;
		setPosition(value);
	}, [player]);

	useEffect(() => {
		const source = episode?.[qualityEpisode];
		if (!source) return;

		let cancelled = false;
		const isQualitySwitchOnly = lastEpisodeIdRef.current === episode?.ordinal;
		lastEpisodeIdRef.current = episode?.ordinal;

		const loadSource = async () => {
			const wasPlaying = player.playing;
			const resumeMs = pendingResumeTimeRef.current;
			pendingResumeTimeRef.current = null;
			const targetTimeSec = resumeMs !== null
				? resumeMs / 1000
				: isQualitySwitchOnly
					? positionRef.current / 1000
					: 0;

			try {
				await player.replaceAsync(source);
				if (cancelled) return;

				player.currentTime = targetTimeSec;
				positionRef.current = targetTimeSec * 1000;
				setPosition(targetTimeSec * 1000);

				if (wasPlaying || resumeMs !== null) {
					player.play();
					setIsPlaying(true);
				} else {
					setIsPlaying(false);
				}
			} catch (err) {
				console.warn('[AnilibriaPlayer] Failed to load source:', err);
			}
		};

		loadSource();

		return () => {
			cancelled = true;
		};
	}, [episode, qualityEpisode, player]);

	const stopTimer = useCallback(() => {
		if (intervalSaveRef.current) {
			clearInterval(intervalSaveRef.current);
			intervalSaveRef.current = null;
		}
	}, []);

	const startTimer = useCallback(() => {
		if (intervalSaveRef.current) return;

		intervalSaveRef.current = setInterval(() => {
			saveAnimeProgressToStorage({
				animeId: animeIdRef.current,
				episode: episodeOrdinalRef.current,
				time: positionRef.current,
			});
		}, 5000);
	}, []);

	const exitFullScreen = useCallback(async () => {
		setIsFullScreen(false);

		StatusBar.setHidden(false);
		if (Platform.OS === 'android') {
			NavigationBar.setHidden(false);
		}

		setPlaying(false);

		await ScreenOrientation.unlockAsync();
	}, [setPlaying]);

	// Отлов нажатия выхода, для закрытия плеера
	useEffect(() => {
		const onBackPress = () => {
			if (isFullScreen) {
				exitFullScreen();
				return true;
			}

			return false;
		};

		const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
		return () => sub.remove();
	}, [isFullScreen, exitFullScreen]);

	// Обновленния высоты плеера для перевода в другой режим работы + очистка при размонтировании
	useEffect(() => {
		const updateScreenDimensions = () => {
			const { width, height } = Dimensions.get('screen');

			setScreenWidth(width);
			setScreenHeight(height);
		};

		const subscription = Dimensions.addEventListener('change', updateScreenDimensions);
		return () => {
			subscription?.remove();
			stopTimer();

			if (timeoutRef.current)
				clearTimeout(timeoutRef.current);
			if (volumeTimeoutRef.current)
				clearTimeout(volumeTimeoutRef.current);

			if (isFullScreenRef.current) {
				StatusBar.setHidden(false);
				if (Platform.OS === 'android') {
					NavigationBar.setHidden(false);
				}
				setPlaying(false);
				ScreenOrientation.unlockAsync().catch(() => {});
			}
		};
	}, [stopTimer, setPlaying]);

	const handleSeekChange = useCallback((value: number) => {
		setPosition(value);
	}, []);

	const handleSeekStart = useCallback(() => {
		stopTimer();

		if (player.playing)
			player.pause();
	}, [player, stopTimer]);

	const handleSeekComplete = useCallback(async (value: number) => {
		player.currentTime = value / 1000;
		positionRef.current = value;
		setPosition(value);

		player.play();
		setIsPlaying(true);
		startTimer();
	}, [player, startTimer]);

	const handlePressInShowControls = useCallback(() => {
		setControlsVisible(true);

		if (timeoutRef.current)
			clearTimeout(timeoutRef.current);
	}, []);

	const handlePressOutShowControls = useCallback(() => {
		timeoutRef.current = setTimeout(() => setControlsVisible(false), 3000);
	}, []);

	const toggleFullscreen = useCallback(async () => {
		if (!isFullScreen) {
			setIsFullScreen(true);

			StatusBar.setHidden(true);
			if (Platform.OS === 'android') {
				NavigationBar.setHidden(true);
			}

			setPlaying(true);

			await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
		} else {
			await exitFullScreen();
		}
	}, [isFullScreen, setPlaying, exitFullScreen]);

	const handleSkip = useCallback((ms: number) => {
		const newPosition = Math.min(Math.max(positionRef.current + ms, 0), duration);
		player.currentTime = newPosition / 1000;
		positionRef.current = newPosition;
		setPosition(newPosition);
	}, [duration, player]);

	const handleVolumeChange = useCallback((value: number) => {
		setVolume(value);
		if (value > 0) {
			prevVolumeRef.current = value;
		}

		if (volumeTimeoutRef.current)
			clearTimeout(volumeTimeoutRef.current);

		volumeTimeoutRef.current = setTimeout(() => {
			player.volume = value / 100;
			saveAnimeVolumeToStorage(value);
		}, 50);
	}, [player]);

	const handleToggleMute = useCallback(() => {
		const nextVolume = volume > 0 ? 0 : (prevVolumeRef.current || 100);
		handleVolumeChange(nextVolume);
	}, [volume, handleVolumeChange]);

	const handlePlay = useCallback(() => {
		if (isPlaying) {
			stopTimer();

			player.pause();
			setIsPlaying(false);
		} else {
			startTimer();

			player.play();
			setIsPlaying(true);
		}
	}, [isPlaying, player, startTimer, stopTimer]);

	const handleResume = useCallback(() => {
		if (!save) return;

		if (save.episode === episode?.ordinal) {
			setSaveTime(save.time);
			player.play();
			setIsPlaying(true);
			startTimer();
		} else {
			pendingResumeTimeRef.current = save.time;
			selectedEpisodeId(save.episode);
		}

		setSave(null);
	}, [save, episode?.ordinal, setSaveTime, player, startTimer, selectedEpisodeId]);

	return (
		<TouchableOpacity
			activeOpacity={1}
			onPressIn={handlePressInShowControls}
			onPressOut={handlePressOutShowControls}
			style={
				isFullScreen ? [
					StyleSheet.absoluteFill,
					styles.fullScreenContainer,
					{ width: screenWidth, height: screenHeight }
				] :
					styles.container
			}>
			<QualityEpisodeModal
				visible={isOpenModalQuality}
				setVisible={setIsOpenModalQuality}
				setQualityEpisode={setQualityEpisode} />
			<VideoView
				player={player}
				style={isFullScreen ?
					[styles.fullScreenVideo, { width: screenWidth, height: screenHeight }]
					: styles.video
				}
				contentFit='cover'
				nativeControls={false} />
			{controlsVisible && (
				<View style={styles.background} />
			)}

			{save && (
				<View style={isFullScreen ? styles.resumeBannerFullScreen : styles.resumeBanner}>
					<View style={styles.resumeLeft}>
						<Text style={styles.resumeTitle}>
							{save.episode} {i18n.t('anime.episode')?.toLowerCase()} • {Formatter.playerTime(save.time)}
						</Text>
						<Text style={styles.resumeSubtitle}>Продолжить?</Text>
					</View>
					<View style={styles.resumeButtons}>
						<TouchableOpacity style={styles.resumeBtnApply} onPress={handleResume}>
							<Text style={styles.resumeBtnApplyText}>Да</Text>
						</TouchableOpacity>
						<TouchableOpacity style={styles.resumeBtnClose} onPress={() => setSave(null)}>
							<Text style={styles.resumeBtnCloseText}>✕</Text>
						</TouchableOpacity>
					</View>
				</View>
			)}

			<View style={styles.controlsContainer}>
				{controlsVisible && (isFullScreen ?
					<View style={styles.infoContainer}>
						<View style={styles.infoContent}>
							<View style={styles.infoLeft}>
								<TouchableOpacity onPress={toggleFullscreen}>
									<ArrowLeftIcon Color={COLOR_TEXT_PRIMARY} Style={{}} />
								</TouchableOpacity>
								<Text style={styles.infoTitle}>{i18n.t('anime.episode')} {episode?.ordinal}</Text>
							</View>
							<View>
								<TouchableOpacity onPress={() => setIsOpenModalQuality(true)}>
									<SettingsIcon Color={COLOR_TEXT_PRIMARY} Style={{}} />
								</TouchableOpacity>
							</View>
						</View>
					</View>
					:
					<View />
				)}

				{controlsVisible && (isFullScreen ?
					<View style={[styles.controlsView, { alignItems: 'center' }]}>
						<View style={styles.progressBar}>
							<Text style={styles.timeText}>{Formatter.playerTime(position)}</Text>
							<Slider
								style={styles.slider}
								minimumValue={0}
								maximumValue={Math.max(duration, 1)}
								value={position}
								onSlidingStart={handleSeekStart}
								onValueChange={handleSeekChange}
								onSlidingComplete={handleSeekComplete}
								minimumTrackTintColor={COLOR_PRIMARY}
								maximumTrackTintColor="#4F4F4F"
								thumbTintColor={COLOR_PRIMARY} />
							<Text style={styles.timeText}>{Formatter.playerTime(duration)}</Text>
						</View>
						<View style={styles.controls}>
							<View style={styles.volumeView}>
								<TouchableOpacity style={[styles.Btn, { marginLeft: 20 }]} onPress={handleToggleMute}>
									<AutoVolumeVideoPlayerIcon
										Color={COLOR_TEXT_PRIMARY}
										Style={{}}
										Width={26}
										Height={26}
										Volume={volume} />
								</TouchableOpacity>
								<Slider
									style={styles.sliderVolume}
									minimumValue={0}
									maximumValue={100}
									value={volume}
									step={1}
									onValueChange={handleVolumeChange}
									minimumTrackTintColor={COLOR_PRIMARY}
									maximumTrackTintColor="#4F4F4F"
									thumbTintColor={COLOR_PRIMARY} />
							</View>
							<View style={{
								marginRight: 160,
								flexDirection: 'row',
								justifyContent: 'space-evenly',
								alignItems: 'flex-end',
								width: '36%'
							}}>
								<TouchableOpacity style={styles.Btn} onPress={() => handleSkip(-10000)}>
									<RewindBackVideoPlayerIcon Color={COLOR_TEXT_PRIMARY} Style={{}} Width={26} Height={26} />
								</TouchableOpacity>

								<TouchableOpacity
									style={styles.Btn}
									disabled={!hasPrevEpisode}
									onPress={onPrevEpisode}>
									<BackwardStepVideoPlayerIcon
										Color={COLOR_TEXT_PRIMARY}
										Style={!hasPrevEpisode ? { opacity: 0.6 } : undefined}
										Width={26}
										Height={26} />
								</TouchableOpacity>

								<TouchableOpacity
									style={styles.button}
									onPress={handlePlay}>
									{isPlaying ?
										<PauseVideoPlayerIcon Color={COLOR_TEXT_PRIMARY} Style={{}} Width={26} Height={26} />
										:
										<PlayVideoPlayerIcon Color={COLOR_TEXT_PRIMARY} Style={{}} Width={26} Height={26} />
									}
								</TouchableOpacity>

								<TouchableOpacity
									style={styles.Btn}
									disabled={!hasNextEpisode}
									onPress={onNextEpisode}>
									<ForwardStepVideoPlayerIcon
										Color={COLOR_TEXT_PRIMARY}
										Style={!hasNextEpisode ? { opacity: 0.6 } : undefined}
										Width={26}
										Height={26} />
								</TouchableOpacity>

								<TouchableOpacity style={styles.Btn} onPress={() => handleSkip(10000)}>
									<RewindForwVideoPlayerIcon Color={COLOR_TEXT_PRIMARY} Style={{}} Width={26} Height={26} />
								</TouchableOpacity>

							</View>
							<TouchableOpacity
								style={[styles.Btn, { marginRight: 20 }]}
								onPress={toggleFullscreen}>
								<MinimizeVideoPlayerIcon
									Color={COLOR_TEXT_PRIMARY}
									Style={{}}
									Width={24}
									Height={24} />
							</TouchableOpacity>
						</View>
					</View>
					:
					<View style={styles.controlsView}>
						<View style={styles.progressBar}>
							<Text style={styles.timeText}>{Formatter.playerTime(position)}</Text>
							<Slider
								style={[styles.slider, { width: '70%', }]}
								minimumValue={0}
								maximumValue={Math.max(duration, 1)}
								value={position}
								onSlidingStart={handleSeekStart}
								onValueChange={handleSeekChange}
								onSlidingComplete={handleSeekComplete}
								minimumTrackTintColor={COLOR_PRIMARY}
								maximumTrackTintColor="#4F4F4F"
								thumbTintColor={COLOR_PRIMARY} />
							<Text style={styles.timeText}>{Formatter.playerTime(duration)}</Text>
						</View>
						<View style={styles.controls}>
							<View style={styles.volumeViewMinimize}>
								<TouchableOpacity style={[styles.Btn, { marginLeft: 20 }]} onPress={handleToggleMute}>
									<AutoVolumeVideoPlayerIcon
										Color={COLOR_TEXT_PRIMARY}
										Style={{}}
										Width={24}
										Height={24}
										Volume={volume} />
								</TouchableOpacity>
								<Slider
									style={styles.sliderVolumeMinimize}
									minimumValue={0}
									maximumValue={100}
									value={volume}
									step={1}
									onValueChange={handleVolumeChange}
									minimumTrackTintColor={COLOR_PRIMARY}
									maximumTrackTintColor="#4F4F4F"
									thumbTintColor={COLOR_PRIMARY} />
							</View>
							<TouchableOpacity
								style={[styles.button, { marginRight: 100 }]}
								onPress={handlePlay}>
								{isPlaying ?
									<PauseVideoPlayerIcon Color={COLOR_TEXT_PRIMARY} Width={18} Height={18} Style={{}} />
									:
									<PlayVideoPlayerIcon Color={COLOR_TEXT_PRIMARY} Width={18} Height={18} Style={{}} />
								}
							</TouchableOpacity>
							<TouchableOpacity
								style={[styles.Btn, { marginRight: 20 }]}
								onPress={toggleFullscreen}>
								<ExpendVideoPlayerIcon
									Color={COLOR_TEXT_PRIMARY}
									Style={{}}
									Width={24}
									Height={24} />
							</TouchableOpacity>
						</View>
					</View>
				)}
			</View>
		</TouchableOpacity>
	);
};

const styles = StyleSheet.create({
	container: {
		width: '90%',
		height: 210,
		marginTop: 32,
		borderRadius: 10,
	},
	infoLeft: {
		...globalStyles.RowCenter,
	},
	infoTitle: {
		...globalStyles.TextPrimary,
		marginLeft: 20,
		fontSize: 16,
	},
	infoContainer: {
		width: '100%',
		marginTop: 15,
		alignItems: 'center',
	},
	infoContent: {
		width: '96%',
		flexDirection: 'row',
		justifyContent: 'space-between',
		paddingHorizontal: 25
	},
	controlsContainer: {
		flexDirection: 'column',
		justifyContent: 'space-between',
		height: '100%'
	},
	background: {
		...globalStyles.FullSize,
		backgroundColor: 'black',
		opacity: 0.2,
		position: 'absolute'
	},
	progressBar: {
		...globalStyles.Center,
		flexDirection: 'row',
	},
	slider: {
		width: '80%',
		height: 8,
	},
	timeText: {
		...globalStyles.TextPrimary,
		fontSize: 12,
	},
	video: {
		width: '100%',
		height: 210,
		position: 'absolute',
		borderRadius: 10,
	},
	controlsView: {
		width: '100%',
	},
	sliderVolume: {
		width: 160,
	},
	sliderVolumeMinimize: {
		width: 100,
	},
	volumeView: {
		flexDirection: 'row',
	},
	volumeViewMinimize: {
		flexDirection: 'row',
	},
	controls: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-end',
		width: '96%',
		height: 55,
		marginBottom: 13,
	},
	button: {
		padding: 11,
		borderRadius: 5,
	},
	fullScreenContainer: {
		zIndex: 1000,
	},
	fullScreenVideo: {
		...globalStyles.FullSize,
		position: 'absolute',
	},
	Btn: {
		padding: 7,
		borderRadius: 5,
	},
	resumeBanner: {
		...globalStyles.RowCenter,
		position: 'absolute',
		bottom: 25,
		left: '5%',
		width: '90%',
		backgroundColor: 'rgba(28, 28, 30, 0.9)',
		borderRadius: 12,
		justifyContent: 'space-between',
		paddingVertical: 10,
		paddingHorizontal: 15,
		borderWidth: 1,
		borderColor: 'rgba(255, 255, 255, 0.1)',
		zIndex: 10,
	},
	resumeBannerFullScreen: {
		...globalStyles.RowCenter,
		position: 'absolute',
		bottom: 90,
		left: 40,
		width: 320,
		backgroundColor: 'rgba(28, 28, 30, 0.95)',
		borderRadius: 12,
		justifyContent: 'space-between',
		paddingVertical: 12,
		paddingHorizontal: 16,
		borderWidth: 1,
		borderColor: 'rgba(255, 255, 255, 0.15)',
		zIndex: 10,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 4,
		elevation: 5,
	},
	resumeLeft: {
		flexDirection: 'column',
		flex: 1,
	},
	resumeTitle: {
		...globalStyles.TextPrimary,
		fontSize: 13,
		fontWeight: '600',
	},
	resumeSubtitle: {
		color: '#A0A0A0',
		fontSize: 11,
		fontFamily: 'Outfit',
		marginTop: 2,
	},
	resumeButtons: {
		...globalStyles.RowCenter,
		marginLeft: 10,
		gap: 8
	},
	resumeBtnClose: {
		padding: 8,
		marginRight: 8,
	},
	resumeBtnCloseText: {
		color: '#707070',
		fontSize: 14,
	},
	resumeBtnApply: {
		backgroundColor: COLOR_PRIMARY,
		paddingVertical: 6,
		paddingHorizontal: 16,
		borderRadius: 20,
	},
	resumeBtnApplyText: {
		...globalStyles.TextPrimary,
		fontSize: 13,
	},
});

export default AnilibriaPlayer;