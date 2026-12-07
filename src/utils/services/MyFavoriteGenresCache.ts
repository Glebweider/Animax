import * as FileSystem from 'expo-file-system/legacy';

export interface ICachedMyFavoriteGenres {
    id: string;
    genres: {
        id: string;
        russian: string;
    }[];
}

const getCacheFilePath = (): string | null => {
    if (!FileSystem.cacheDirectory) return null;
    return `${FileSystem.cacheDirectory}my_favorite_genres_cache.json`;
};

export const CacheMyFavoriteGenresService = {
    saveList: async (list: ICachedMyFavoriteGenres[]): Promise<void> => {
        try {
            const path = getCacheFilePath();
            if (!path) return;

            const jsonString = JSON.stringify(list);
            await FileSystem.writeAsStringAsync(path, jsonString, {
                encoding: FileSystem.EncodingType.UTF8,
            });
        } catch (error) {
            console.error('[Cache] Failed to write cache file:', error);
        }
    },

    getList: async (): Promise<ICachedMyFavoriteGenres[] | null> => {
        try {
            const path = getCacheFilePath();
            if (!path) return null;

            const fileInfo = await FileSystem.getInfoAsync(path);

            if (!fileInfo.exists) {
                return null;
            }

            const jsonString = await FileSystem.readAsStringAsync(path, {
                encoding: FileSystem.EncodingType.UTF8,
            });

            return JSON.parse(jsonString) as ICachedMyFavoriteGenres[];
        } catch (error) {
            console.error('[Cache] Failed to read cache file:', error);
            return null;
        }
    },

    clear: async (): Promise<void> => {
        try {
            const path = getCacheFilePath();
            if (!path) return;

            const fileInfo = await FileSystem.getInfoAsync(path);
            if (fileInfo.exists) {
                await FileSystem.deleteAsync(path);
            }
        } catch (error) {
            console.error('[Cache] Failed to delete cache file:', error);
        }
    }
};