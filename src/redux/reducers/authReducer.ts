import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
	email: string;
	password: string;
}

interface DataState {
	avatar: string;
	fullname: string;
	nickname: string;
	phonenumber: string;
}

interface UserState {
	email: string;
	password: string;
	interests: string[];
	avatar: string;
	fullname: string;
	nickname: string;
	phonenumber: string;
}

const initialState: UserState = {
	email: '',
	password: '',
	interests: [],
	avatar: '',
	fullname: '',
	nickname: '',
	phonenumber: '',
};

const authSlice = createSlice({
	name: 'auth',
	initialState,
	reducers: {
		setEmailAndPasswordUser: (state, action: PayloadAction<AuthState>) => {
			state.email = action.payload.email;
			state.password = action.payload.password;
		},
		setSkip: (state, action: PayloadAction<boolean | undefined>) => {
			if (action.payload !== false) {
				state.interests = [];
			}
		},
		addInterest: (state, action: PayloadAction<string>) => {
			const index = state.interests.indexOf(action.payload);
			if (index === -1) {
				state.interests.push(action.payload);
			} else {
				state.interests.splice(index, 1);
			}
		},
		setDataUser: (state, action: PayloadAction<DataState>) => {
			state.avatar = action.payload.avatar;
			state.fullname = action.payload.fullname;
			state.nickname = action.payload.nickname;
			state.phonenumber = action.payload.phonenumber;
		},
		clearAuth: () => initialState,
	},
});

export const { setEmailAndPasswordUser, setSkip, addInterest, setDataUser, clearAuth } = authSlice.actions;

export default authSlice.reducer;