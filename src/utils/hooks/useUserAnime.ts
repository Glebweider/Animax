import { useDispatch, useSelector } from "react-redux";
import { useCallback, useMemo, useRef } from "react";

// Redux
import { RootState } from "@Redux/store";
import { addAnime, removeAnime } from "@Redux/reducers/userReducer";

// Rest
import useRemoveAnimeListUser from "@Rest/anime/removeAnimeListUser";
import useAddAnimeList from "@Rest/anime/addAnimeListUser";


export const useUserAnime = (animeId: string | number | undefined) => {
    const dispatch = useDispatch();
    const aId = animeId !== undefined && animeId !== null && animeId !== '' ? String(animeId) : '';
    const pendingRef = useRef(false);

    const userAnimeList = useSelector((state: RootState) => state.userReducer.animelist);

    const { addAnimeListUser } = useAddAnimeList();
    const { removeAnimeListUser } = useRemoveAnimeListUser();

    const isInMyList = useMemo(() => {
        if (!userAnimeList || !aId) return false;

        return userAnimeList.some(id => id === aId);
    }, [userAnimeList, aId]);

    const toggleAnimeList = useCallback(async () => {
        if (!aId || pendingRef.current) return;

        pendingRef.current = true;
        const wasInList = isInMyList;

        dispatch(wasInList ? removeAnime(aId) : addAnime(aId));

        try {
            const response = wasInList ? await removeAnimeListUser(aId) : await addAnimeListUser(aId);

            if (!response) {
                dispatch(wasInList ? addAnime(aId) : removeAnime(aId));
            }
        } catch {
            dispatch(wasInList ? addAnime(aId) : removeAnime(aId));
        } finally {
            pendingRef.current = false;
        }
    }, [aId, isInMyList, dispatch, removeAnimeListUser, addAnimeListUser]);

    return { isInMyList, toggleAnimeList };
};