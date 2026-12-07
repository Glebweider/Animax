import { StyleSheet, View, Text, TextInput, TextInputKeyPressEvent, TouchableOpacity } from 'react-native';
import globalStyles from '@Styles/index';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

// Components
import ApplyButton from '@Components/buttons/Apply';
import BackButton from '@Components/buttons/Back';

// Data
import { COLOR_PRIMARY } from '@Data/constants';

// Rest
import useRecoverPassword from '@Rest/user/recoverPasswordUser';
import useForgotPasswordUser from '@Rest/user/forgotPasswordUser';

// Redux
import { RootState } from '@Redux/store';
import { setExpiresAt } from '@Redux/reducers/forgotPasswordReducer';
import { Formatter } from '@Utils/functions';


const ForgotPasswordCodeVerifyScreen = ({ navigation }) => {
	const dispatch = useDispatch();
	const state = useSelector((state: RootState) => state.forgotPasswordReducer);

	const { recoverPasswordUser } = useRecoverPassword();
	const { forgotPasswordUser } = useForgotPasswordUser();

	const calculateTimeLeft = () => {
		const remaining = state.expiresAt - Date.now();
		return remaining > 0 ? remaining : 0;
	};

	const [timeLeft, setTimeLeft] = useState<number>(calculateTimeLeft);
	const [pins, setPins] = useState<string[]>(['', '', '', '']);
	const [focusedIndex, setFocusedIndex] = useState<number>(0);
	const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

	const inputRefs = useRef<Array<TextInput | null>>([null, null, null, null]);

	const parseExpiresAt = (value: string | number): number => {
		const num = Number(value);
		if (Number.isFinite(num) && num > 0) return num;
		const parsed = Date.parse(String(value));
		return Number.isFinite(parsed) ? parsed : 0;
	};

	useEffect(() => {
		setTimeLeft(calculateTimeLeft());

		const interval = setInterval(() => {
			const remaining = state.expiresAt - Date.now();
			if (remaining <= 0) {
				setTimeLeft(0);
				clearInterval(interval);
			} else {
				setTimeLeft(remaining);
			}
		}, 1000);

		return () => clearInterval(interval);
	}, [state.expiresAt]);

	const isCodeComplete = pins.join('').length === 4;
	const handlePinInputChange = (index: number, text: string) => {
		const digits = text.replace(/[^0-9]/g, '');

		if (digits.length > 1) {
			const newPins = ['', '', '', ''];
			for (let i = 0; i < 4 && i < digits.length; i++) {
				newPins[i] = digits[i];
			}
			setPins(newPins);
			const nextFocus = Math.min(digits.length, 3);
			inputRefs.current[nextFocus]?.focus();
			return;
		}

		const newPins = [...pins];
		newPins[index] = digits;
		setPins(newPins);

		if (digits !== '' && index < pins.length - 1)
			inputRefs.current[index + 1]?.focus();
	};

	const handleKeyPress = (index: number, e: TextInputKeyPressEvent) => {
		if (e.nativeEvent.key === 'Backspace') {
			if (pins[index] === '' && index > 0) {
				const newPins = [...pins];
				newPins[index - 1] = '';
				setPins(newPins);
				inputRefs.current[index - 1]?.focus();
			}
		}
	};

	const handlePinSubmit = async () => {
		if (!isCodeComplete || timeLeft <= 0 || isSubmitting) return;
		setIsSubmitting(true);

		try {
			const enteredPin = pins.join('');
			if (await recoverPasswordUser(state.data, enteredPin))
				navigation.navigate('ForgotPasswordResetPasswordScreen');
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleResendCode = async () => {
		if (isSubmitting) return;
		setIsSubmitting(true);
		setPins(['', '', '', '']);
		inputRefs.current[0]?.focus();

		try {
			const response = await forgotPasswordUser(state.data);
			if (response)
				dispatch(setExpiresAt(parseExpiresAt(response.expiresAt)));
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View style={styles.container}>
			<BackButton
				onPress={() => navigation.navigate('ForgotPasswordMethodsScreen')}
				text="Forgot Password" />

			<View style={styles.content}>
				<Text
					numberOfLines={1}
					ellipsizeMode="tail"
					style={styles.contentText}>
					Code has been sent to {state.data}
				</Text>

				<View style={styles.pinContainer}>
					{pins.map((pin, index) => (
						<TextInput
							key={index}
							ref={(ref) => { inputRefs.current[index] = ref; }}
							style={index === focusedIndex ? styles.pinInputActive : styles.pinInputInactive}
							onChangeText={(text) => handlePinInputChange(index, text)}
							onKeyPress={(e) => handleKeyPress(index, e)}
							onFocus={() => setFocusedIndex(index)}
							value={pin}
							keyboardType="numeric"
							maxLength={index === 0 ? 4 : 1} />
					))}
				</View>

				<View style={{ flexDirection: 'row' }}>
					{timeLeft > 0 ? (
						<>
							<Text style={styles.resendCodeText}>Resend code in </Text>
							<Text style={styles.resendCodeTimer}>{Formatter.mmss(timeLeft)}</Text>
						</>
					) : (
						<TouchableOpacity onPress={handleResendCode}>
							<Text style={[styles.resendCodeTimer, { textDecorationLine: 'underline' }]}>
								Resend Code
							</Text>
						</TouchableOpacity>
					)}
				</View>
			</View>

			<ApplyButton
				onPress={handlePinSubmit}
				isActiveButton={!isCodeComplete || timeLeft <= 0 || isSubmitting}
				style={{ width: '90%' }}
				text="Verify" />
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: 'center'
	},
	content: {
		...globalStyles.Center,
		width: '90%',
		height: '74%'
	},
	resendCodeText: {
		...globalStyles.TextPrimary,
		fontSize: 14
	},
	resendCodeTimer: {
		color: COLOR_PRIMARY,
		fontFamily: 'Outfit',
		fontSize: 14
	},
	pinContainer: {
		flexDirection: 'row',
		width: '100%',
		justifyContent: 'space-evenly',
		marginTop: 50,
		marginBottom: 50
	},
	pinInputInactive: {
		...globalStyles.TextPrimary,
		width: 80,
		height: 60,
		borderWidth: 1,
		borderColor: '#35383F',
		borderRadius: 10,
		textAlign: 'center',
		fontSize: 18
	},
	pinInputActive: {
		...globalStyles.TextPrimary,
		width: 80,
		height: 60,
		borderWidth: 1,
		borderColor: COLOR_PRIMARY,
		borderRadius: 10,
		textAlign: 'center',
		fontSize: 18
	},
	contentText: {
		...globalStyles.TextPrimary,
		fontSize: 13,
		width: '86%',
		textAlign: 'center'
	},
});

export default ForgotPasswordCodeVerifyScreen;