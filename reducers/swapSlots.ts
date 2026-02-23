import { CaseReducer, PayloadAction } from '@reduxjs/toolkit';
import { getTargetInventory, itemDurability } from '../helpers';
import { Inventory, InventoryType, SlotWithItem, State } from '../typings';
import { CLOTHING_SLOTS } from '../store/inventory';
import { fetchNui } from '../utils/fetchNui';

const applyClothing = (equipmentItems: any[]) => {
  const clothingData: Record<number, any> = {};
  for (const [slotKey, config] of Object.entries(CLOTHING_SLOTS)) {
    const slotNum = Number(slotKey);
    const item = equipmentItems[slotNum - 1];
    if (item && item.name && item.metadata?.drawable !== undefined) {
      clothingData[slotNum] = {
        component_type: config.component_type,
        component_id: config.component_id,
        drawable: item.metadata.drawable ?? 0,
        texture: item.metadata.texture ?? 0,
        item_name: item.name,
      };
    } else {
      clothingData[slotNum] = null;
    }
  }
  fetchNui('updateClothing', clothingData);
};

export const swapSlotsReducer: CaseReducer<
  State,
  PayloadAction<{
    fromSlot: SlotWithItem;
    fromType: Inventory['type'];
    toSlot: SlotWithItem;
    toType: Inventory['type'];
  }>
> = (state, action) => {
  const { fromSlot, fromType, toSlot, toType } = action.payload;
  const { sourceInventory, targetInventory } = getTargetInventory(state, fromType, toType);
  const curTime = Math.floor(Date.now() / 1000);
  const fromItem = sourceInventory.items[fromSlot.slot - 1];
  const toItem = targetInventory.items[toSlot.slot - 1];

  // ---- UNEQUIP: PLAYEREQUIPMENT -> PLAYER ----
  if (fromType === InventoryType.PLAYEREQUIPMENT && toType === InventoryType.PLAYER) {
    sourceInventory.items[fromSlot.slot - 1] = { slot: fromSlot.slot };
    applyClothing(state.playerEquipment.items);
    return;
  }

  // ---- EQUIP: PLAYER -> PLAYEREQUIPMENT ----
  if (fromType === InventoryType.PLAYER && toType === InventoryType.PLAYEREQUIPMENT) {
    if (!fromItem.metadata || !fromItem.metadata.equipment_slot) return;

    const allowedSlots: number[] = fromItem.metadata.equipment_slot;
    if (!allowedSlots.includes(toSlot.slot)) return;

    // Hapus item yang sama kalau sudah ada di slot lain
    targetInventory.items.forEach((element, index) => {
      if (
        fromItem.name === element.name &&
        JSON.stringify(fromItem.metadata) === JSON.stringify(element.metadata)
      ) {
        targetInventory.items[index] = { slot: element.slot };
      }
    });

    targetInventory.items[toSlot.slot - 1] = {
      ...sourceInventory.items[fromSlot.slot - 1],
      slot: toSlot.slot,
      durability: itemDurability(fromSlot.metadata, curTime),
      metadata: fromItem.metadata,
    };

    applyClothing(state.playerEquipment.items);
    return;
  }

  // ---- SWAP antar PLAYEREQUIPMENT ----
  if (toType === InventoryType.PLAYEREQUIPMENT) {
    if (
      !fromItem.metadata?.equipment_slot ||
      !toItem.metadata?.equipment_slot
    ) return;

    const fromAllowed: number[] = fromItem.metadata.equipment_slot;
    const toAllowed: number[] = toItem.metadata.equipment_slot;

    // Keduanya harus saling compatible
    if (!fromAllowed.includes(toSlot.slot) || !toAllowed.includes(fromSlot.slot)) return;
  }

  // Swap normal
  [sourceInventory.items[fromSlot.slot - 1], targetInventory.items[toSlot.slot - 1]] = [
    {
      ...targetInventory.items[toSlot.slot - 1],
      slot: fromSlot.slot,
      durability: itemDurability(toSlot.metadata, curTime),
      metadata: toSlot.metadata,
    },
    {
      ...sourceInventory.items[fromSlot.slot - 1],
      slot: toSlot.slot,
      durability: itemDurability(fromSlot.metadata, curTime),
      metadata: fromSlot.metadata,
    },
  ];

  if (toType === InventoryType.PLAYEREQUIPMENT || fromType === InventoryType.PLAYEREQUIPMENT) {
    applyClothing(state.playerEquipment.items);
  }
};