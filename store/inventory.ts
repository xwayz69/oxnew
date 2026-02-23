import { createSlice, current, isFulfilled, isPending, isRejected, PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '.';
import { Slot, State } from '../typings';
import {
  moveSlotsReducer,
  refreshSlotsReducer,
  setupInventoryReducer,
  stackSlotsReducer,
  swapSlotsReducer,
} from '../reducers';
import { Category } from '../typings/category';

// ============================================================
// CLOTHING SLOT CONFIG
// Setiap slot merepresentasikan 1 component GTA
// component_type: 'ped_component' atau 'ped_prop'
// component_id: ID component GTA (0-11 untuk clothes, 0-7 untuk props)
// ============================================================
export const CLOTHING_SLOTS: Record<number, {
  label: string;
  component_type: 'ped_component' | 'ped_prop';
  component_id: number;
  icon: string; // nama file icon
}> = {
  // ---- PED COMPONENTS (Clothes) ----
  1:  { label: 'Mask',              component_type: 'ped_component', component_id: 1,  icon: 'mask'       },
  2:  { label: 'Torso',             component_type: 'ped_component', component_id: 3,  icon: 'torso'      },
  3:  { label: 'Legs',              component_type: 'ped_component', component_id: 4,  icon: 'legs'       },
  4:  { label: 'Bags',  component_type: 'ped_component', component_id: 5,  icon: 'bag'        },
  5:  { label: 'Shoes',             component_type: 'ped_component', component_id: 6,  icon: 'shoe'       },
  6:  { label: 'Accessories',       component_type: 'ped_component', component_id: 7,  icon: 'accessory'  },
  7:  { label: 'Undershirt',        component_type: 'ped_component', component_id: 8,  icon: 'undershirt' },
  8:  { label: 'Body Armor',        component_type: 'ped_component', component_id: 9,  icon: 'armor'      },
  9:  { label: 'Decals',            component_type: 'ped_component', component_id: 10, icon: 'decal'      },
  10: { label: 'Top / Jacket',      component_type: 'ped_component', component_id: 11, icon: 'top'        },
  // ---- PED PROPS ----
  11: { label: 'Hat',               component_type: 'ped_prop',      component_id: 0,  icon: 'hat'        },
  12: { label: 'Glasses',           component_type: 'ped_prop',      component_id: 1,  icon: 'glasses'    },
  13: { label: 'Ear Accessory',     component_type: 'ped_prop',      component_id: 2,  icon: 'ear'        },
  14: { label: 'Watch',             component_type: 'ped_prop',      component_id: 6,  icon: 'watch'      },
  15: { label: 'Bracelet',          component_type: 'ped_prop',      component_id: 7,  icon: 'bracelet'   },
};

// Generate empty equipment slots (slot 1-15)
const generateEmptyEquipmentSlots = (): Slot[] =>
  Array.from({ length: 15 }, (_, i) => ({ slot: i + 1 }));

const initialState: State = {
  leftInventory: {
    id: '',
    type: '',
    slots: 0,
    maxWeight: 0,
    items: [],
  },
  rightInventory: {
    id: '',
    type: '',
    slots: 0,
    maxWeight: 0,
    items: [],
  },
  additionalMetadata: new Array(),
  itemAmount: 1,
  currentItemAmount: 0,
  shiftPressed: false,
  controlPressed: false,
  isBusy: false,
  playerEquipment: {
    id: 'playerEquipment',
    type: 'playerEquipment',
    slots: 15,
    items: generateEmptyEquipmentSlots(),
    maxWeight: undefined,
    label: undefined,
    groups: undefined
  },
  seletedCategory: 'ALL',
  showPopup: false,
  confirmPopup: false,
  category: {
    ['ALL']:      { type: 'blacklist', list: {} },
    ['POTION']:   { type: 'whitelist', list: { 'water': true, 'burger': true } },
    ['WAND']:     { type: 'whitelist', list: {} },
    ['CLOTHES']:  { type: 'whitelist', list: {} },
    ['BOX']:      { type: 'whitelist', list: {} },
    ['EQUPMENT']: { type: 'whitelist', list: {} },
    ['OTHER']:    { type: 'whitelist', list: {} },
  },
  categoryText: ['ALL', 'POTION', 'WAND', 'CLOTHES', 'BOX', 'EQUPMENT', 'OTHER']
};

export const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    stackSlots: stackSlotsReducer,
    swapSlots: swapSlotsReducer,
    setupInventory: setupInventoryReducer,
    moveSlots: moveSlotsReducer,
    refreshSlots: refreshSlotsReducer,
    setAdditionalMetadata: (state, action: PayloadAction<Array<{ metadata: string; value: string }>>) => {
      const metadata = [];
      for (let i = 0; i < action.payload.length; i++) {
        const entry = action.payload[i];
        if (!state.additionalMetadata.find((el) => el.value === entry.value)) metadata.push(entry);
      }
      state.additionalMetadata = [...state.additionalMetadata, ...metadata];
    },
    setItemAmount: (state, action: PayloadAction<number>) => {
      state.itemAmount = action.payload;
    },
    setCurrentItemAmount: (state, action: PayloadAction<number>) => {
      state.currentItemAmount = action.payload;
    },
    setShiftPressed: (state, action: PayloadAction<boolean>) => {
      state.shiftPressed = action.payload;
    },
    setControlPressed: (state, action: PayloadAction<boolean>) => {
      state.controlPressed = action.payload;
    },
    setContainerWeight: (state, action: PayloadAction<number>) => {
      const container = state.leftInventory.items.find((item) => item.metadata?.container === state.rightInventory.id);
      if (!container) return;
      container.weight = action.payload;
    },
    setCategory: (state, action: PayloadAction<Category>) => {
      state.category = action.payload;
    },
    setCategoryText: (state, action: PayloadAction<Array<string>>) => {
      state.categoryText = action.payload;
    },
    setSeletedCategory: (state, action: PayloadAction<string>) => {
      state.seletedCategory = action.payload;
    },
    setShowPopup: (state, action: PayloadAction<boolean>) => {
      state.showPopup = action.payload;
    },
    setConfirmPopup: (state, action: PayloadAction<boolean>) => {
      state.confirmPopup = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder.addMatcher(isPending, (state) => {
      state.isBusy = true;
      state.history = {
        leftInventory: current(state.leftInventory),
        rightInventory: current(state.rightInventory),
      };
    });
    builder.addMatcher(isFulfilled, (state) => {
      state.isBusy = false;
    });
    builder.addMatcher(isRejected, (state) => {
      if (state.history && state.history.leftInventory && state.history.rightInventory) {
        state.leftInventory = state.history.leftInventory;
        state.rightInventory = state.history.rightInventory;
      }
      state.isBusy = false;
    });
  },
});

export const {
  setAdditionalMetadata,
  setItemAmount,
  setShiftPressed,
  setControlPressed,
  setupInventory,
  swapSlots,
  moveSlots,
  stackSlots,
  refreshSlots,
  setContainerWeight,
  setCategory,
  setCategoryText,
  setSeletedCategory,
  setShowPopup,
  setConfirmPopup,
  setCurrentItemAmount,
} = inventorySlice.actions;

export const selectLeftInventory    = (state: RootState) => state.inventory.leftInventory;
export const selectPlayerEquipment  = (state: RootState) => state.inventory.playerEquipment;
export const selectRightInventory   = (state: RootState) => state.inventory.rightInventory;
export const selectItemAmount       = (state: RootState) => state.inventory.itemAmount;
export const selectCurrentItemAmount= (state: RootState) => state.inventory.currentItemAmount;
export const selectShowPopup        = (state: RootState) => state.inventory.showPopup;
export const selectConfirmPopup     = (state: RootState) => state.inventory.confirmPopup;
export const selectIsBusy           = (state: RootState) => state.inventory.isBusy;
export const seletedCategory        = (state: RootState) => state.inventory.seletedCategory;
export const getCategory            = (state: RootState) => state.inventory.category;
export const getCategoryText        = (state: RootState) => state.inventory.categoryText;

export default inventorySlice.reducer;