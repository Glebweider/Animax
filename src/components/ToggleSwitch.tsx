import React, { useEffect, useRef, useState } from 'react';
import globalStyles from '@Styles/index';
import { TouchableOpacity, StyleSheet, Animated } from 'react-native';

// Data
import { COLOR_PRIMARY, COLOR_TEXT_PRIMARY } from '@Data/constants';


interface ToggleSwitchProps {
	isOn: boolean;
	onToggle: (value: boolean) => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ isOn, onToggle }) => {
	const [isActive, setIsActive] = useState<boolean>(Boolean(isOn));
	const toggleAnim = useRef(new Animated.Value(isOn ? 1 : 0)).current;

	useEffect(() => {
		const next = Boolean(isOn);
		setIsActive(next);
		Animated.timing(toggleAnim, {
			toValue: next ? 1 : 0,
			duration: 300,
			useNativeDriver: false,
		}).start();
	}, [isOn, toggleAnim]);

	const toggleSwitch = () => {
		const newIsActive = !isActive;
		setIsActive(newIsActive);
		onToggle(newIsActive);

		Animated.timing(toggleAnim, {
			toValue: newIsActive ? 1 : 0,
			duration: 300,
			useNativeDriver: false,
		}).start();
	};

	const translateX = toggleAnim.interpolate({
		inputRange: [0, 1],
		outputRange: [1, 27],
	});

	const backgroundColor = toggleAnim.interpolate({
		inputRange: [0, 1],
		outputRange: ['#35383F', COLOR_PRIMARY],
	});

	return (
		<TouchableOpacity style={globalStyles.Center} onPress={toggleSwitch}>
			<Animated.View style={[styles.switchContainer, { backgroundColor }]}>
				<Animated.View style={[styles.circle, { transform: [{ translateX }] }]} />
			</Animated.View>
		</TouchableOpacity>
	);
};

const styles = StyleSheet.create({
	switchContainer: {
		width: 58,
		height: 30,
		borderRadius: 17,
		justifyContent: 'center',
		paddingHorizontal: 2
	},
	circle: {
		width: 26,
		height: 25,
		borderRadius: 15,
		backgroundColor: COLOR_TEXT_PRIMARY
	},
});

export default ToggleSwitch;
