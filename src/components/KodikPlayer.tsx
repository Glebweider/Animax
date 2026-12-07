import React, { useEffect, useState } from 'react';
import { WebView } from 'react-native-webview';
import { Text, View } from 'react-native';

// Components
import { BallIndicator } from '@Components/BallIndicator';

// Data
import { COLOR_BACKGROUND_PRIMARY, COLOR_PRIMARY, COLOR_TEXT_PRIMARY } from '@Data/constants';


interface KodikPlayerProps {
    shikimoriId: string | number;
}

const KodikPlayer: React.FC<KodikPlayerProps> = ({ shikimoriId }) => {
    const [animeLink, setAnimeLink] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        if (!shikimoriId) {
            setAnimeLink('');
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setAnimeLink('');
        setLoading(true);

        const loadVideo = async () => {
            try {
                const response = await fetch(
                    `${process.env.EXPO_PUBLIC_KODIK_API_URL}/search?shikimori_id=${encodeURIComponent(String(shikimoriId))}&limit=1&token=${process.env.EXPO_PUBLIC_KODIK_API_KEY}`,
                    {
                        signal: controller.signal,
                        headers: {
                            "Content-Type": 'application/json',
                            "Accept": 'application/json',
                        }
                    }
                );

                const data = await response.json();

                if (data?.results?.[0]?.link) {
                    const link = data.results[0].link;
                    setAnimeLink(link.startsWith('http') ? link : `https:${link}`);
                }
            } catch (err: unknown) {
                if (!(err instanceof Error && err.name === 'AbortError')) {
                    console.log('Error loading Kodik video:', err);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadVideo();

        return () => {
            controller.abort();
        };
    }, [shikimoriId]);

    if (loading) {
        return (
            <View style={{ height: 280, justifyContent: 'center', alignItems: 'center' }}>
                <BallIndicator color={COLOR_PRIMARY} />
            </View>
        );
    }

    if (!animeLink) return <Text style={{ color: COLOR_TEXT_PRIMARY, marginTop: 20 }}>Not Found</Text>;

    return (
        <WebView
            style={{ backgroundColor: COLOR_BACKGROUND_PRIMARY, flex: 1, marginTop: 20 }}
            containerStyle={{ width: '94%', height: 280 }}
            allowsFullscreenVideo={true}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            scalesPageToFit={false}
            source={{
                html: `
                <iframe src="${animeLink}"
                    id="kodik-player"
                    frameborder="0"
                    allowfullscreen
                    allow="autoplay *; fullscreen *"
                    style="border: 0; width: 100%; height: 250px; border-radius: 20px;">
                </iframe>
            `}}/>
    );
};

export default KodikPlayer;
