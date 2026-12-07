import React, { useCallback, useMemo } from 'react';
import globalStyles from '@Styles/index';
import { StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';

// Components
import { AnimeCard, AnimeCardSkeleton } from '@Components/cards/Anime';

// Data
import { COLOR_PRIMARY_DARK } from '@Data/constants';

// Utils
import { i18n } from '@Utils/localization';

// Interface
import { IAnimeMedium } from '@Interfaces/HomeScreen.interface';


interface TopAnimeListsProps {
    data: IAnimeMedium[];
    text: string;
    limit?: number;
    selectAnime: (value: React.SetStateAction<IAnimeMedium>) => void;
    navigate: () => void;
}

const WIDTH = 150;
const HEIGHT = 200;
const ITEM_WIDTH = WIDTH + 12;

const TopAnimeLists: React.FC<TopAnimeListsProps> = React.memo(({ data, text, limit = 5, selectAnime, navigate }) => {
    const keyExtractor = useCallback((item: IAnimeMedium) => String(item.id), []);

    const renderItem = useCallback(({ item }: { item: IAnimeMedium }) => (
        <AnimeCard
            onPress={() => selectAnime(item)}
            item={item}
            width={WIDTH}
            height={HEIGHT} />
    ), [selectAnime]);

    const getItemLayout = useCallback((_: any, index: number) => ({
        length: ITEM_WIDTH,
        offset: ITEM_WIDTH * index,
        index,
    }), []);

    const listEmptyComponent = useMemo(() => (
        <>
            {Array.from({ length: limit }, (_, i) => (
                <AnimeCardSkeleton
                    key={i}
                    width={WIDTH}
                    height={HEIGHT} />
            ))}
        </>
    ), [limit]);

    return (
        <View style={styles.container}>
            <View style={styles.dataContainer}>
                <Text style={styles.text}>{i18n.t(text)}</Text>
                <TouchableOpacity onPress={navigate}>
                    <Text style={styles.textSeeAll}>{i18n.t('home.seeall')}</Text>
                </TouchableOpacity>
            </View>
            <FlatList
                data={data}
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                getItemLayout={getItemLayout}
                ListEmptyComponent={listEmptyComponent}
                contentContainerStyle={{ paddingHorizontal: 10, marginTop: 10 }} />
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: 255,
        alignItems: 'center'
    },
    dataContainer: {
        flexDirection: 'row',
        width: '90%',
        justifyContent: 'space-between',
        marginTop: 20
    },
    text: {
        ...globalStyles.TextPrimary,
        fontSize: 15
    },
    textSeeAll: {
        color: COLOR_PRIMARY_DARK,
        fontSize: 12,
        fontFamily: 'Outfit'
    },
});

export default TopAnimeLists;