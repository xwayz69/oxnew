import { CaseReducer, PayloadAction } from '@reduxjs/toolkit';
import { getTargetInventory, itemDurability } from '../helpers';
import { Inventory, InventoryType, Slot, SlotWithItem, State } from '../typings';
import { CLOTHING_SLOTS } from '../store/inventory';
import { fetchNui } from '../utils/fetchNui';

// ============================================================
// Helper: kirim NUI ke server untuk apply clothing
// Dipanggil setiap kali item di-equip / di-unequip
// ============================================================
const applyClothing = (equipmentItems: Slot[]) => {
  // Bangun object: { slot -> { component_type, component_id, drawable, texture } }
  const clothingData: Record<number, {
    component_type: 'ped_component' | 'ped_prop';
    component_id: number;
    drawable: number;
    texture: number;
    item_name: string;
  } | null> = {};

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
      // Slot kosong -> reset ke default (server handle)
      clothingData[slotNum] = null;
    }
  }

  fetchNui('updateClothing', clothingData);
};

export const moveSlotsReducer: CaseReducer<
  State,
  PayloadAction<{
    fromSlot: SlotWithItem;
    fromType: Inventory['type'];
    toSlot: Slot;
    toType: Inventory['type'];
    count: number;
  }>
> = (state, action) => {
  const { fromSlot, fromType, toSlot, toType, count } = action.payload;
  const { sourceInventory, targetInventory } = getTargetInventory(state, fromType, toType);
  const pieceWeight = fromSlot.weight / fromSlot.count;
  const curTime = Math.floor(Date.now() / 1000);
  const fromItem = sourceInventory.items[fromSlot.slot - 1];

  // ---- UNEQUIP: PLAYEREQUIPMENT -> PLAYER ----
  if (fromType === InventoryType.PLAYEREQUIPMENT && toType === InventoryType.PLAYER) {
    // pindahkan item ke player inventory
    targetInventory.items[toSlot.slot - 1] = {
      ...fromItem,
      count: count,
      weight: pieceWeight * count,
      slot: toSlot.slot,
      durability: itemDurability(fromItem.metadata, curTime),
      metadata: fromItem.metadata,
    };
    // kosongkan slot equipment
    sourceInventory.items[fromSlot.slot - 1] = { slot: fromSlot.slot };

    // Kirim update clothing ke server
    applyClothing(state.playerEquipment.items);
    return;
  }

  // ---- EQUIP: PLAYER -> PLAYEREQUIPMENT ----
  if (toType === InventoryType.PLAYEREQUIPMENT) {
    // Validasi: item harus punya metadata.equipment_slot
    if (!fromItem.metadata || !fromItem.metadata.equipment_slot) {
      console.warn(`[Clothing] Item ${fromItem.name} tidak punya metadata.equipment_slot`);
      return;
    }

    // Cek apakah slot tujuan ada di equipment_slot item
    const allowedSlots: number[] = fromItem.metadata.equipment_slot;
    const isAllowed = allowedSlots.includes(toSlot.slot);

    if (!isAllowed) {
      console.warn(`[Clothing] Item ${fromItem.name} tidak bisa masuk slot ${toSlot.slot}`);
      return;
    }

    // Jika ada item SAMA yang sudah di-equip di slot lain, hapus dulu
    targetInventory.items.forEach((element, index) => {
      if (
        fromItem.name === element.name &&
        JSON.stringify(fromItem.metadata) === JSON.stringify(element.metadata)
      ) {
        targetInventory.items[index] = { slot: element.slot };
      }
    });

    // Taruh item ke slot equipment
    targetInventory.items[toSlot.slot - 1] = {
      ...fromItem,
      count: count,
      weight: pieceWeight * count,
      slot: toSlot.slot,
      durability: itemDurability(fromItem.metadata, curTime),
      metadata: fromItem.metadata,
    };

    // Kurangi dari source (player inventory)
    sourceInventory.items[fromSlot.slot - 1] =
      fromSlot.count - count > 0
        ? {
            ...sourceInventory.items[fromSlot.slot - 1],
            count: fromSlot.count - count,
            weight: pieceWeight * (fromSlot.count - count),
          }
        : { slot: fromSlot.slot };

    // Kirim update clothing ke server
    applyClothing(state.playerEquipment.items);
    return;
  }

  // ---- MOVE BIASA (non-equipment) ----
  if (fromType === InventoryType.SHOP || fromType === InventoryType.CRAFTING) {
    targetInventory.items[toSlot.slot - 1] = {
      ...fromItem,
      count: count,
      weight: pieceWeight * count,
      slot: toSlot.slot,
      durability: itemDurability(fromItem.metadata, curTime),
      metadata: fromItem.metadata,
    };
    return;
  }

  targetInventory.items[toSlot.slot - 1] = {
    ...fromItem,
    count: count,
    weight: pieceWeight * count,
    slot: toSlot.slot,
    durability: itemDurability(fromItem.metadata, curTime),
    metadata: fromItem.metadata,
  };

  sourceInventory.items[fromSlot.slot - 1] =
    fromSlot.count - count > 0
      ? {
          ...sourceInventory.items[fromSlot.slot - 1],
          count: fromSlot.count - count,
          weight: pieceWeight * (fromSlot.count - count),
        }
      : { slot: fromSlot.slot };
};