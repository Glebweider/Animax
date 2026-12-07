import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated, Easing, Image } from 'react-native';
import globalStyles from '@Styles/index';
import { FlatList } from 'react-native-gesture-handler';

// Components
import BackButton from '@Components/buttons/Back';
import ContactUs from '@Components/ContactUs';
import CreateTicketModal from '@Components/modals/CreateTicketModal';

// Data
import {
	COLOR_BACKGROUND_SECONDARY, COLOR_PRIMARY,
	COLOR_TEXT_PRIMARY, COLOR_TEXT_SECONDARY
} from '@Data/constants';

// Utils
import { Formatter } from '@Utils/functions';
import { i18n } from '@Utils/localization';
import { socket } from '@Utils/socket';

// Interface
import { ITicket } from '@Interfaces/HelpCenterScreen.interface';

// Rest
import useGetUserTickets from '@Rest/user/getUserTickets';


const TicketCard = React.memo(({ item, onPress }: { item: ITicket; onPress: (ticket: ITicket) => void }) => (
	<TouchableOpacity
		style={styles.containerTicket}
		onPress={() => onPress(item)}>
		<View style={{ flexDirection: 'row', alignItems: 'center' }}>
			<Image
				source={{ uri: `${process.env.EXPO_PUBLIC_API_URL}/api/cdn/avatar/${item.adminId}` }}
				style={styles.avatarTicket} />
			<View style={styles.dataTicket}>
				<Text style={{ color: COLOR_TEXT_PRIMARY }}>{item.adminNickname}</Text>
				<Text
					numberOfLines={1}
					ellipsizeMode="tail"
					style={{ color: '#9CA3AF', marginTop: 5, fontSize: 13 }}>
					{item.reason}
				</Text>
			</View>
		</View>
		<Text style={{ color: '#9CA3AF', marginRight: 15, fontSize: 10, marginTop: 15 }}>
			{Formatter.date(item.createdAt)}
		</Text>
	</TouchableOpacity>
));

const HelpCenterScreen = ({ navigation }: any) => {
	const [selectMethodHelp, setSelectMethodHelp] = useState<'SUPPORT' | 'ContactUs'>('SUPPORT');
	const [openModal, setOpenModal] = useState<boolean>(false);
	const [tabBarWidth, setTabBarWidth] = useState<number>(352);

	const [tickets, setTickets] = useState<ITicket[]>([]);

	const moveValue = useRef(new Animated.Value(0)).current;
	const { getUserTickets } = useGetUserTickets();

	const isSupportTab = selectMethodHelp === 'SUPPORT';

	useEffect(() => {
		let cancelled = false;

		const fetchData = async () => {
			const response = await getUserTickets();
			if (!cancelled && Array.isArray(response)) {
				setTickets(response);
			}
		};
		fetchData();

		const handleTicketCreated = (ticket: ITicket) => {
			setTickets((prevTickets) => [...prevTickets, ticket]);
		};

		socket?.on('ticketCreated', handleTicketCreated);

		return () => {
			cancelled = true;
			socket?.off('ticketCreated', handleTicketCreated);
		};
	}, []);

	useEffect(() => {
		const animation = Animated.timing(moveValue, {
			toValue: isSupportTab ? 0 : tabBarWidth / 2,
			duration: 200,
			easing: Easing.linear,
			useNativeDriver: true,
		});

		animation.start();

		return () => {
			animation.stop();
		};
	}, [isSupportTab, moveValue, tabBarWidth]);

	const handlePressTicket = useCallback((ticket: ITicket) => {
		navigation.navigate('ReportScreen', { ticket });
	}, [navigation]);

	const renderTicket = useCallback(({ item }: { item: ITicket }) => (
		<TicketCard item={item} onPress={handlePressTicket} />
	), [handlePressTicket]);

	return (
		<View style={styles.container}>
			<BackButton navigation={navigation} text={i18n.t('profile.helpcenter')} />
			<CreateTicketModal
				visible={openModal}
				setVisible={setOpenModal} />
			<View style={styles.methodsContainer}>
				<View style={styles.methodsTextContainer}>
					<TouchableOpacity
						onPress={() => setSelectMethodHelp('SUPPORT')}
						style={styles.methodContainer}>
						<Text style={isSupportTab ? styles.methodTextActive : styles.methodText}>{i18n.t('helpCenter.support')}</Text>
					</TouchableOpacity>
					<TouchableOpacity
						onPress={() => setSelectMethodHelp('ContactUs')}
						style={styles.methodContainer}>
						<Text style={!isSupportTab ? styles.methodTextActive : styles.methodText}>{i18n.t('helpCenter.contactUs')}</Text>
					</TouchableOpacity>
				</View>
				<View style={styles.line} onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}>
					<Animated.View style={[styles.lineActive, {
						transform: [{ translateX: moveValue }],
					}]} />
				</View>
			</View>
			<View style={globalStyles.FullScreen}>
				{isSupportTab ?
					<>
						<FlatList
							style={{ width: '92%', flexGrow: 0 }}
							data={tickets}
							keyExtractor={(item) => String(item.id)}
							renderItem={renderTicket}
						/>
						{tickets.length < 2 && (
							<TouchableOpacity style={styles.containerButton} onPress={() => setOpenModal(true)}>
								<Text style={styles.textButton}>{i18n.t('helpCenter.newTicket')}</Text>
							</TouchableOpacity>
						)}
					</>
					:
					<ContactUs />
				}
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: 'center'
	},
	containerButton: {
		...globalStyles.ModalPanel,
		width: '74%',
		padding: 16,
		borderRadius: 15,
		justifyContent: 'center',
		marginTop: 15
	},
	textButton: {
		color: 'white',
		fontSize: 16,
		fontFamily: 'Outfit'
	},
	containerTicket: {
		width: '100%',
		height: 90,
		backgroundColor: COLOR_BACKGROUND_SECONDARY,
		marginTop: 24,
		borderRadius: 20,
		flexDirection: 'row',
		justifyContent: 'space-between'
	},
	avatarTicket: {
		width: 64,
		height: 64,
		borderRadius: 50,
		marginLeft: 15
	},
	dataTicket: {
		flexDirection: 'column',
		marginLeft: 15,
		maxWidth: 210
	},
	methodsContainer: {
		width: '92%',
		marginTop: 15
	},
	methodsTextContainer: {
		flexDirection: 'row',
		justifyContent: 'center'
	},
	methodContainer: {
		...globalStyles.Center,
		width: '50%'
	},
	methodText: {
		color: COLOR_TEXT_SECONDARY,
		fontSize: 15,
		fontFamily: 'Outfit'
	},
	methodTextActive: {
		color: COLOR_PRIMARY,
		fontSize: 15,
		fontFamily: 'Outfit'
	},
	line: {
		width: '100%',
		backgroundColor: '#35383F',
		height: 3,
		borderRadius: 50,
		marginTop: 18
	},
	lineActive: {
		width: '50%',
		backgroundColor: COLOR_PRIMARY,
		height: 4,
		borderRadius: 50
	},
});

export default HelpCenterScreen;