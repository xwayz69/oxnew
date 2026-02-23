import React from 'react';
import { useAppSelector } from '../../store';
import { selectPlayerEquipment, selectRightInventory, CLOTHING_SLOTS } from '../../store/inventory';
import InventorySlot from './InventorySlot';

// ============================================================
// Layout:
//
//  [ L1 ] [         ] [ R1 ]
//  [ L2 ] [  model  ] [ R2 ]
//  [ L3 ] [         ] [ R3 ]
//  [ L4 ] [         ] [ R4 ]
//  [ L5 ] [         ] [ R5 ]
//       [B1][B2][B3][B4][B5]
//
//  LEFT  (Props)  : slot 11-15  (Hat, Glasses, Ear, Watch, Bracelet)
//  RIGHT (Clothes): slot 1-5    (Mask, Torso, Legs, Bags, Shoes)
//  BOTTOM         : slot 6-10   (Accessories, Undershirt, Armor, Decals, Top)
// ============================================================

const LEFT_SLOTS   = [11, 12, 13, 14, 15];
const RIGHT_SLOTS  = [1, 2, 3, 4, 5];
const BOTTOM_SLOTS = [6, 7, 8, 9, 10];

const PlayerEquipment: React.FC = () => {
  const rightInventoryId = useAppSelector(selectRightInventory).id || '';
  const inventory        = useAppSelector(selectPlayerEquipment);

  if (rightInventoryId !== '') return <></>;

  const renderSlot = (slotNum: number) => {
    const item = inventory.items[slotNum - 1];
    return (
      <InventorySlot
        key={`${inventory.type}-${inventory.id}-${item.slot}`}
        item={item}
        ref={null}
        inventoryType={inventory.type}
        inventoryGroups={inventory.groups}
        inventoryId={inventory.id}
        inventorySide="left"
      />
    );
  };

  return (
    <div id="eq-wrapper">

      {/* TOP: kiri | model | kanan */}
      <div className="eq-top">

        {/* KIRI: 5 Props */}
        <div className="eq-col eq-col-left">
          {LEFT_SLOTS.map((slotNum) => (
            <div key={slotNum} className={`eq-slot-wrap eq-slot-left slot-${slotNum}`}>
              {renderSlot(slotNum)}
              <span className="eq-label eq-label-right">{CLOTHING_SLOTS[slotNum].label}</span>
            </div>
          ))}
        </div>

        {/* CENTER: player model */}
        <div className="eq-model">
          <div id="player-equipment-image" />
        </div>

        {/* KANAN: 5 Clothes atas */}
        <div className="eq-col eq-col-right">
          {RIGHT_SLOTS.map((slotNum) => (
            <div key={slotNum} className={`eq-slot-wrap eq-slot-right slot-${slotNum}`}>
              <span className="eq-label eq-label-left">{CLOTHING_SLOTS[slotNum].label}</span>
              {renderSlot(slotNum)}
            </div>
          ))}
        </div>

      </div>

      {/* gold divider */}
      <div className="eq-divider" />

      {/* BOTTOM: 5 Clothes bawah */}
      <div className="eq-bottom">
        {BOTTOM_SLOTS.map((slotNum) => (
          <div key={slotNum} className={`eq-slot-wrap-bottom slot-${slotNum}`}>
            {renderSlot(slotNum)}
            <span className="eq-label eq-label-bottom">{CLOTHING_SLOTS[slotNum].label}</span>
          </div>
        ))}
      </div>

    </div>
  );
};

export default PlayerEquipment;