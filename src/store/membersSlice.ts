import { createSlice } from '@reduxjs/toolkit';
import { sampleMembers } from '../data/sampleData';
import type { Member } from '../types';

const initialState: Member[] = sampleMembers;

/** The trip members are fixed for this app, so there are no reducers yet. */
export const membersSlice = createSlice({
  name: 'members',
  initialState,
  reducers: {},
});
