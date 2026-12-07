import { useEffect } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { ApolloClient, ApolloLink, ApolloProvider, HttpLink, InMemoryCache, Observable } from '@apollo/client';
import * as NavigationBar from 'expo-navigation-bar';
import { Platform, StatusBar } from 'react-native';
import { Provider } from 'react-redux';

// Utils
import { getSettingsNSFWFromStorage } from '@Utils/functions';

// Components
import { AlertProvider } from '@Components/alert/AlertContext';

// Data
import { COLOR_BACKGROUND_PRIMARY } from '@Data/constants';

// Stack
import StackNavigator from '@Stack/StackNavigator';

// Redux
import store from '@Redux/store';


const AppTheme = {
	...DefaultTheme,
	colors: {
		...DefaultTheme.colors,
		background: COLOR_BACKGROUND_PRIMARY,
	},
};

const MAX_429_RETRIES = 3;
let isThrottled = false;
let requestQueue: Array<() => void> = [];

const throttlingLink = new ApolloLink((operation, forward) => {
	return new Observable((observer) => {
		let subscription: { unsubscribe: () => void } | null = null;
		let isUnsubscribed = false;
		let retryCount = 0;

		const executeRequest = () => {
			if (isUnsubscribed) return;
			let retried = false;

			subscription = forward(operation).subscribe({
				next: (result) => {
					if (result.errors?.some(err => err.message?.includes('429')) && retryCount < MAX_429_RETRIES) {
						retried = true;
						retryCount += 1;
						handle429();
					} else {
						observer.next(result);
					}
				},
				error: (error) => {
					if ((error?.statusCode === 429 || error?.message?.includes('429')) && retryCount < MAX_429_RETRIES) {
						retried = true;
						retryCount += 1;
						handle429();
					} else {
						observer.error(error);
					}
				},
				complete: () => {
					if (!retried) {
						observer.complete();
					}
				},
			});
		};

		const handle429 = () => {
			if (isUnsubscribed) return;
			if (!isThrottled) {
				isThrottled = true;
				setTimeout(() => {
					isThrottled = false;

					const queueToExecute = [...requestQueue];
					requestQueue = [];

					queueToExecute.forEach((retry) => retry());
				}, 1500);
			}

			requestQueue.push(executeRequest);
		};

		if (isThrottled) {
			requestQueue.push(executeRequest);
		} else {
			executeRequest();
		}

		return () => {
			isUnsubscribed = true;
			if (subscription) subscription.unsubscribe();
		};
	});
});

export const nsfwLink = new ApolloLink((operation, forward) => {
	operation.variables = {
		...operation.variables,
		censored: getSettingsNSFWFromStorage() ?? false,
	};

	return forward(operation);
});

const httpLink = new HttpLink({ uri: `${process.env.EXPO_PUBLIC_SHIKIMORI_API_URL}/api/graphql` });
const client = new ApolloClient({
	link: ApolloLink.from([nsfwLink, throttlingLink, httpLink]),
	cache: new InMemoryCache({
		typePolicies: {
			Anime: {
				fields: {
					poster: {
						merge(existing = {}, incoming) {
							return { ...existing, ...incoming };
						},
					},
				},
			},
		},
	}),
});

const App = () => {
	useEffect(() => {
		if (Platform.OS !== 'android') return;

		NavigationBar.setVisibilityAsync('hidden').catch(() => {});

		let hideTimer: ReturnType<typeof setTimeout> | null = null;
		const subscription = NavigationBar.addVisibilityListener(({ visibility }) => {
			if (visibility === 'visible') {
				if (hideTimer) clearTimeout(hideTimer);
				hideTimer = setTimeout(() => {
					NavigationBar.setVisibilityAsync('hidden').catch(() => {});
				}, 2000);
			}
		});

		return () => {
			if (hideTimer) clearTimeout(hideTimer);
			subscription.remove();
		};
	}, []);

	return (
		<ApolloProvider client={client}>
			<Provider store={store}>
				<AlertProvider>
					<StatusBar backgroundColor={COLOR_BACKGROUND_PRIMARY} />
					<NavigationContainer theme={AppTheme}>
						<StackNavigator />
					</NavigationContainer>
				</AlertProvider>
			</Provider>
		</ApolloProvider>
	);
};

export default App;