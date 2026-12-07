import { useMemo } from 'react';
import globalStyles from '@Styles/index';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useQuery } from '@apollo/client';
import { useDispatch, useSelector } from 'react-redux';

// Components
import BackButton from '@Components/buttons/Back';
import ApplyButton from '@Components/buttons/Apply';

// Data
import { COLOR_PRIMARY, COLOR_PRIMARY_LIGHT } from '@Data/constants';

// Redux
import { RootState } from '@Redux/store';
import { addInterest } from '@Redux/reducers/authReducer';

// Interface
import { IInterest } from '@Interfaces/AccountSetupInterest.interface';

// GraphQl
import { GET_GENRES } from '@GraphQl/getGenres';
import { BallIndicator } from '@Components/BallIndicator';


const AuthAccountSetupInterestScreen = ({ navigation }) => {
	const dispatch = useDispatch();
	const InterestsState = useSelector((state: RootState) => state.authReducer);

	const { data, loading, error } = useQuery(GET_GENRES);

	const genresAnime: IInterest[] = data?.genres ?? [];
	const selectedInterestsSet = useMemo(() => new Set(InterestsState.interests), [InterestsState.interests]);
	const hasInterests = InterestsState.interests.length > 0;

	return (
		<View style={styles.container}>
			<ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
				<BackButton
					onPress={() => navigation.navigate('AuthSignUp')}
					text="Choose Your Interest" />
				<View style={{ width: '90%' }}>
					<Text style={styles.titleText}>Choose your interests and get the best anime recommendations. Don't worry, you can always change it later.</Text>
				</View>
				{loading ? (
					<BallIndicator color={COLOR_PRIMARY_LIGHT} size={90} count={8} />
				) : error ? (
					<Text style={[styles.titleText, { marginTop: 30, textAlign: 'center' }]}>{error.message}</Text>
				) : (
					<View style={styles.interestsContainer}>
						{genresAnime.map((genre) => (
							<TouchableOpacity
								key={genre.id}
								onPress={() => dispatch(addInterest(genre.id))}
								style={[
									styles.interestContainer,
									selectedInterestsSet.has(genre.id)
									&& { backgroundColor: COLOR_PRIMARY }
								]}>
								<Text style={styles.interestText}>{genre.name}</Text>
							</TouchableOpacity>
						))}
					</View>
				)}
			</ScrollView>
			<View style={styles.buttonsContainer}>
				<ApplyButton
					onPress={() => navigation.navigate('AuthAccountSetupData')}
					isActiveButton={false}
					style={styles.buttonSkip}
					text={'Skip'} />

				<ApplyButton
					onPress={() => navigation.navigate('AuthAccountSetupData')}
					isActiveButton={!hasInterests}
					style={styles.applyButton}
					text={'Continue'} />
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	scrollContainer: {
		flexGrow: 1,
		paddingBottom: 85
	},
	container: {
		flex: 1,
		alignItems: 'center'
	},
	applyButton: {
		width: '48%',
		marginTop: 0
	},
	buttonSkip: {
		width: '48%',
		backgroundColor: '#35383F',
		marginTop: 0
	},
	interestContainer: {
		...globalStyles.Center,
		marginTop: 24,
		marginLeft: 12,
		paddingRight: 25,
		paddingLeft: 25,
		height: 45,
		borderColor: COLOR_PRIMARY,
		borderWidth: 1,
		borderRadius: 50,
	},
	interestText: {
		...globalStyles.TextPrimary,
		fontSize: 14
	},
	titleText: {
		...globalStyles.TextPrimary,
		fontSize: 14
	},
	interestsContainer: {
		width: '94%',
		flexDirection: 'row',
		flexWrap: 'wrap'
	},
	buttonsContainer: {
		width: '90%',
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 15,
		marginTop: 15
	}
});

export default AuthAccountSetupInterestScreen;