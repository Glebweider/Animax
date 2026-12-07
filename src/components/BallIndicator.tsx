import React, { useEffect } from 'react';
import globalStyles from '@Styles/index';
import { StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
	useSharedValue,
	useAnimatedStyle,
	withRepeat,
	withTiming,
	cancelAnimation,
	Easing,
	SharedValue,
} from 'react-native-reanimated';


interface BallIndicatorProps {
	size?: number;
	color?: string;
	count?: number;
	style?: StyleProp<ViewStyle>;
}

interface BallProps {
	index: number;
	count: number;
	size: number;
	ballSize: number;
	color: string;
	progress: SharedValue<number>;
}

const Ball: React.FC<BallProps> = React.memo(({ index, count, size, ballSize, color, progress }) => {
	const angle = (index * 360) / count;
	const radius = (size - ballSize) / 2;
	const rad = (angle * Math.PI) / 180;
	const left = radius + radius * Math.cos(rad);
	const top = radius + radius * Math.sin(rad);

	const animatedStyle = useAnimatedStyle(() => {
		const phase = (progress.value - index / count + 1) % 1;
		const scale = 0.4 + 0.6 * (1 - phase);
		const opacity = 0.2 + 0.8 * (1 - phase);

		return {
			transform: [{ scale }],
			opacity,
		};
	});

	return (
		<Animated.View
			style={[
				{
					position: 'absolute',
					width: ballSize,
					height: ballSize,
					borderRadius: ballSize / 2,
					backgroundColor: color,
					left,
					top,
				},
				animatedStyle,
			]}
		/>
	);
});

export const BallIndicator: React.FC<BallIndicatorProps> = ({
	size = 40,
	color = '#000000',
	count = 8,
	style
}) => {
	const progress = useSharedValue(0);

	useEffect(() => {
		progress.value = withRepeat(
			withTiming(1, { duration: 1200, easing: Easing.linear }),
			-1,
			false
		);

		return () => {
			cancelAnimation(progress);
		};
	}, [progress]);

	const ballSize = size / 5;

	return (
		<View style={[globalStyles.Center, { width: size, height: size }, style]}>
			{Array.from({ length: count }, (_, index) => (
				<Ball
					key={index}
					index={index}
					count={count}
					size={size}
					ballSize={ballSize}
					color={color}
					progress={progress}
				/>
			))}
		</View>
	);
};
