import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Filter {
	id: string;
	text: string;
}

interface SortState {
	filter: Filter[];
}

const initialState: SortState = {
	filter: [],
};

const sortSlice = createSlice({
	name: 'sort',
	initialState,
	reducers: {
		addFilter: (state, action: PayloadAction<Filter>) => {
			const id = String(action.payload.id);
			const index = state.filter.findIndex(filter => String(filter.id) === id);
			if (index === -1) {
				state.filter.push({ ...action.payload, id });
			} else {
				state.filter.splice(index, 1);
			}
		},
		reset: (state) => {
			state.filter = [];
		},
	},
});

export const { addFilter, reset } = sortSlice.actions;

export default sortSlice.reducer;