import { RouteProp, useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, FlatList, TextInput, KeyboardAvoidingView, Platform } from 'react-native';

// Styles
import globalStyles from '@Styles/index';

// Interface
import { IMessage, ITicket } from '@Interfaces/HelpCenterScreen.interface';

// Components
import BackButton from '@Components/buttons/Back';
import { useAlert } from '@Components/alert/AlertContext';

// Data
import { COLOR_BACKGROUND_SECONDARY, COLOR_TEXT_TERTIARY } from '@Data/constants';

// Redux
import { RootState } from '@Redux/store';

// Utils
import sendNotification from '@Utils/notifications';
import { socket } from '@Utils/socket';


type TicketDetailsRouteProp = RouteProp<{ TicketDetails: { ticket: ITicket } }, 'TicketDetails'>;

const ReportScreen = ({ navigation }: any) => {
	const route = useRoute<TicketDetailsRouteProp>();
	const ticket = route.params?.ticket;
	const { showAlert } = useAlert();

	const [messages, setMessages] = useState<IMessage[]>(ticket?.messages ?? []);
	const [newMessage, setNewMessage] = useState<string>('');

	const userState = useSelector((state: RootState) => state.userReducer);

	useEffect(() => {
		if (!ticket?.id || !socket) return;

		socket.emit('connectToTicket', ticket.id);

		const handleException = (error: any) => {
			showAlert(typeof error === 'string' ? error : (error?.message ?? 'Socket error'));
		};

		const handleNewMessage = (data: IMessage) => {
			setMessages((prevMessages) => [...prevMessages, data]);
			if (data.senderId !== userState.uuid) {
				sendNotification(ticket.adminNickname ?? 'Support', data.text);
			}
		};

		socket.on('exception', handleException);
		socket.on('newMessage', handleNewMessage);

		return () => {
			socket?.off('exception', handleException);
			socket?.off('newMessage', handleNewMessage);
		};
	}, [ticket?.id, ticket?.adminNickname, userState.uuid, showAlert]);

	const sendMessage = useCallback(() => {
		if (newMessage.trim() && ticket?.id) {
			socket?.emit('sendMessage', { message: newMessage.trim(), ticketId: ticket.id });
			setNewMessage('');
		}
	}, [newMessage, ticket?.id]);

	const renderMessage = useCallback(({ item }: { item: IMessage }) => (
		<View
			style={[
				styles.messageContainer,
				item.senderId === userState.uuid ? styles.userMessage : styles.adminMessage,
			]}>
			<Text style={styles.messageText}>{item.text}</Text>
		</View>
	), [userState.uuid]);

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
			<BackButton navigation={navigation} text={`Chat ${ticket?.reason ?? ''}`} />
			<FlatList
				data={messages}
				renderItem={renderMessage}
				keyExtractor={(item, index) => String(item.id ?? index)}
				contentContainerStyle={styles.messagesContainer}
				style={{ width: '94%' }} />
			<View style={styles.inputContainer}>
				<TextInput
					value={newMessage}
					onChangeText={setNewMessage}
					placeholderTextColor={COLOR_TEXT_TERTIARY}
					placeholder="Type a message..."
					style={styles.input} />
				<TouchableOpacity onPress={sendMessage} style={styles.sendButton}>
					<Text style={globalStyles.TextPrimary}>Send</Text>
				</TouchableOpacity>
			</View>
		</KeyboardAvoidingView>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: 'center'
	},
	messagesContainer: {
		flexGrow: 1
	},
	messageContainer: {
		maxWidth: '80%',
		marginVertical: 8,
		padding: 10,
		borderRadius: 10,
		backgroundColor: '#333'
	},
	userMessage: {
		alignSelf: 'flex-end',
		backgroundColor: '#333333'
	},
	adminMessage: {
		alignSelf: 'flex-start',
		backgroundColor: '#2B2A2A'
	},
	messageText: {
		...globalStyles.TextPrimary,
	},
	inputContainer: {
		...globalStyles.RowCenter,
		padding: 10,
		marginBottom: 10
	},
	input: {
		...globalStyles.Input,
		height: 'auto',
        padding: 14,
		borderRadius: 15,
		backgroundColor: COLOR_BACKGROUND_SECONDARY
	},
	sendButton: {
		marginLeft: 10,
		backgroundColor: '#4CAF50',
		padding: 14,
		borderRadius: 15
	},
});

export default ReportScreen;