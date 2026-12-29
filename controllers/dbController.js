const { sequelize } = require('../config/database');
const {
  Buyer, Customer, Cutter, Fabricator, Finisher, Printer, Supplier, RawMaterial, Unit,
  PI, PIProduct, PO, POItem, Receipt, ReceiptItem, Cutting, CuttingItem,
  Accessory, AccessoryPO, AccessoryPOItem, AccessoryReceipt, AccessoryReceiptItem,
  PrinterIssue, PrinterReceive, StitcherIssue, StitcherReceive, Finishing, Shipment
} = require('../models');

// Helpers to compute validations
async function validateDbState(data, companyId) {
  let pis = data.pis;
  if (pis === undefined) {
    pis = (await PI.findAll({ where: { companyId }, include: [{ model: PIProduct, as: 'products' }] })).map(p => p.toJSON());
  }

  let pos = data.pos;
  if (pos === undefined) {
    pos = (await PO.findAll({ where: { companyId }, include: [{ model: POItem, as: 'items' }] })).map(p => p.toJSON());
  }

  let receipts = data.receipts;
  if (receipts === undefined) {
    receipts = (await Receipt.findAll({ where: { companyId }, include: [{ model: ReceiptItem, as: 'items' }] })).map(r => r.toJSON());
  }

  let accessoryPos = data.accessoryPos;
  if (accessoryPos === undefined) {
    accessoryPos = (await AccessoryPO.findAll({ where: { companyId }, include: [{ model: AccessoryPOItem, as: 'items' }] })).map(p => p.toJSON());
  }

  let accessoryReceipts = data.accessoryReceipts;
  if (accessoryReceipts === undefined) {
    accessoryReceipts = (await AccessoryReceipt.findAll({ where: { companyId }, include: [{ model: AccessoryReceiptItem, as: 'items' }] })).map(r => r.toJSON());
  }

  let cuttings = data.cuttings;
  if (cuttings === undefined) {
    cuttings = (await Cutting.findAll({ where: { companyId }, include: [{ model: CuttingItem, as: 'items' }] })).map(c => c.toJSON());
  }

  let printerJobs = data.printerJobs;
  if (printerJobs === undefined) {
    const [issues, receives] = await Promise.all([
      PrinterIssue.findAll({ where: { companyId } }),
      PrinterReceive.findAll({ where: { companyId } })
    ]);
    printerJobs = {
      issues: issues.map(i => i.toJSON()),
      receives: receives.map(r => r.toJSON())
    };
  }

  let stitcherJobs = data.stitcherJobs;
  if (stitcherJobs === undefined) {
    const [issues, receives] = await Promise.all([
      StitcherIssue.findAll({ where: { companyId } }),
      StitcherReceive.findAll({ where: { companyId } })
    ]);
    stitcherJobs = {
      issues: issues.map(i => i.toJSON()),
      receives: receives.map(r => r.toJSON())
    };
  }

  let finishing = data.finishing;
  if (finishing === undefined) {
    finishing = (await Finishing.findAll({ where: { companyId } })).map(f => f.toJSON());
  }

  let shipments = data.shipments;
  if (shipments === undefined) {
    shipments = (await Shipment.findAll({ where: { companyId } })).map(s => s.toJSON());
  }

  const rawMaterials = (await RawMaterial.findAll({ where: { companyId } })).map(m => m.toJSON());

  // 1. RM Stock IN Validation: qty received cannot exceed ordered PO quantity (grouped by supplier + material + color)
  if (data.receipts !== undefined) {
  for (let rIdx = 0; rIdx < receipts.length; rIdx++) {
    const rec = receipts[rIdx];
    const recItems = rec.items || [];
    for (let iIdx = 0; iIdx < recItems.length; iIdx++) {
      const item = recItems[iIdx];
      if (!item.name || !item.qty) continue;

      // Find total ordered in POs for this supplier + material + color
      const orderedQty = pos
         .filter(po => po.supplier === rec.supplier)
         .flatMap(po => (po.items || []).filter(it => it.name === item.name && (it.color || '') === (item.color || '')))
         .reduce((sum, it) => sum + Number(it.qty || 0), 0);

      // Find total received in other receipts for this supplier + material + color
      const alreadyReceived = receipts
         .filter(r => r.id !== rec.id && r.supplier === rec.supplier)
         .flatMap(r => (r.items || []).filter(it => it.name === item.name && (it.color || '') === (item.color || '')))
         .reduce((sum, it) => sum + Number(it.qty || 0), 0);

      const available = orderedQty - alreadyReceived;
      if (orderedQty > 0 && Number(item.qty) > available) {
        return `VALIDATION ERROR in RM Stock IN: Received quantity (${item.qty}) for "${item.name}" exceeds available PO balance (${available}) for supplier "${rec.supplier}".`;
      }
    }
  }
  }

  // 1b. Accessory Stock IN Validation: qty received cannot exceed ordered PO quantity (grouped by supplier + material + color)
  if (data.accessoryReceipts !== undefined) {
  for (let rIdx = 0; rIdx < accessoryReceipts.length; rIdx++) {
    const rec = accessoryReceipts[rIdx];
    const recItems = rec.items || [];
    for (let iIdx = 0; iIdx < recItems.length; iIdx++) {
      const item = recItems[iIdx];
      if (!item.name || !item.qty) continue;

      // Find total ordered in POs for this supplier + material + color
      const orderedQty = accessoryPos
         .filter(po => po.supplier === rec.supplier)
         .flatMap(po => (po.items || []).filter(it => it.name === item.name && (it.color || '') === (item.color || '')))
         .reduce((sum, it) => sum + Number(it.qty || 0), 0);

      // Find total received in other receipts for this supplier + material + color
      const alreadyReceived = accessoryReceipts
         .filter(r => r.id !== rec.id && r.supplier === rec.supplier)
         .flatMap(r => (r.items || []).filter(it => it.name === item.name && (it.color || '') === (item.color || '')))
         .reduce((sum, it) => sum + Number(it.qty || 0), 0);

      const available = orderedQty - alreadyReceived;
      if (orderedQty > 0 && Number(item.qty) > available) {
        return `VALIDATION ERROR in Accessory Stock IN: Received quantity (${item.qty}) for "${item.name}" exceeds available PO balance (${available}) for supplier "${rec.supplier}".`;
      }
    }
  }
  }

  // ---- 2% TOLERANCE VALIDATION (commented out) ----
  // for (let cIdx = 0; cIdx < cuttings.length; cIdx++) {
  //   const cut = cuttings[cIdx];
  //   const cutItems = cut.items || [];
  //   const selectedPi = pis.find(p => p.piNo === cut.piNo);
  //   for (let iIdx = 0; iIdx < cutItems.length; iIdx++) {
  //     const item = cutItems[iIdx];
  //     if (!item.itemNo) continue;
  //     if (item.qty && Number(item.qty) > 0) {
  //       if (selectedPi) {
  //         const matchingProduct = selectedPi.products.find(p => p.itemNo === item.itemNo);
  //         if (matchingProduct) {
  //           const piQty = Number(matchingProduct.qty || 0);
  //           const limit = piQty * 1.02; // 2% allowance
  //           const totalCutOther = cuttings
  //             .filter(c => c.id !== cut.id && c.piNo === cut.piNo)
  //             .flatMap(c => (c.items || []).filter(it => it.itemNo === item.itemNo))
  //             .reduce((sum, it) => sum + Number(it.qty || 0), 0);
  //           const totalCutCurrent = cutItems
  //             .filter(it => it.itemNo === item.itemNo)
  //             .reduce((sum, it) => sum + Number(it.qty || 0), 0);
  //           if (totalCutCurrent + totalCutOther > limit) {
  //             return `VALIDATION ERROR in Cutting: Total cut quantity (${totalCutCurrent + totalCutOther}) for Item "${item.itemNo}" under PI "${cut.piNo}" exceeds order quantity with 2% allowance limit (${limit} pcs).`;
  //           }
  //         }
  //       }
  //     }
  // ---- END 2% TOLERANCE VALIDATION ----

  // 2b. Cutting Raw Material Validation: used + rejection cannot exceed available stock
  if (data.cuttings !== undefined) {
  for (let cIdx = 0; cIdx < cuttings.length; cIdx++) {
    const cut = cuttings[cIdx];
    const cutItems = cut.items || [];

    for (let iIdx = 0; iIdx < cutItems.length; iIdx++) {
      const item = cutItems[iIdx];
      if (!item.itemNo) continue;

      // Validate raw material used + rejection doesn't exceed RM Stock IN received quantity + master openingQty
      if (item.rawMaterial) {
        const masterRM = rawMaterials.find(m => m.name === item.rawMaterial && (m.color || '') === (item.rawMaterialColor || ''));
        const openingQty = masterRM ? Number(masterRM.openingQty || 0) : 0;

        const totalReceived = receipts
          .flatMap(r => r.items || [])
          .filter(it => it.name === item.rawMaterial && it.color === item.rawMaterialColor)
          .reduce((sum, it) => sum + Number(it.qty || 0), 0);

        const totalConsumedOther = cuttings
          .filter(c => c.id !== cut.id)
          .flatMap(c => c.items || [])
          .filter(it => it.rawMaterial === item.rawMaterial && it.rawMaterialColor === item.rawMaterialColor)
          .reduce((sum, it) => sum + Number(it.rawMaterialUsed || 0) + Number(it.rawMaterialRejection || 0), 0);

        const totalConsumedCurrentOther = cutItems
          .slice(0, iIdx)
          .filter(it => it.rawMaterial === item.rawMaterial && it.rawMaterialColor === item.rawMaterialColor)
          .reduce((sum, it) => sum + Number(it.rawMaterialUsed || 0) + Number(it.rawMaterialRejection || 0), 0);

        const totalConsumed = totalConsumedOther + totalConsumedCurrentOther;
        const currentUsage = Number(item.rawMaterialUsed || 0) + Number(item.rawMaterialRejection || 0);
        const availableStock = openingQty + totalReceived - totalConsumed;

        if (currentUsage > availableStock) {
          return `VALIDATION ERROR in Cutting: Raw material consumption (${currentUsage}) for "${item.rawMaterial}" (${item.rawMaterialColor || 'Natural'}) exceeds available stock (${availableStock}).`;
        }
      }
    }
  }
  }

  // 3. Printer Issue Validation
  const printerIssues = printerJobs.issues || [];
  const printerReceives = printerJobs.receives || [];
  if (data.printerJobs !== undefined) {
  for (let idx = 0; idx < printerIssues.length; idx++) {
    const issue = printerIssues[idx];
    if (!issue.piNo || !issue.itemNo || !issue.qty) continue;

    // Check if the product requires printing in PI
    const matchingPi = pis.find(p => p.piNo === issue.piNo);
    if (matchingPi) {
      const matchProduct = matchingPi.products.find(pr => pr.itemNo === issue.itemNo);
      if (matchProduct && matchProduct.printing !== 'Yes') {
        return `VALIDATION ERROR in Printer Job Issue: Item "${issue.itemNo}" in PI "${issue.piNo}" does not require printing.`;
      }
    }

    // Check total panels cut for this PI + ItemNo
    const totalCut = cuttings
      .filter(c => c.piNo === issue.piNo)
      .flatMap(c => c.items || [])
      .filter(it => it.itemNo === issue.itemNo)
      .reduce((sum, it) => sum + Number(it.qty || 0), 0);

    // Check total already issued to printers (excluding current record if it's an update, or across all if new)
    const totalIssuedOther = printerIssues
      .filter((i, iIdx) => iIdx !== idx && i.piNo === issue.piNo && i.itemNo === issue.itemNo)
      .reduce((sum, i) => sum + Number(i.qty || 0), 0);

    const availableToIssue = totalCut - totalIssuedOther;
    if (Number(issue.qty) > availableToIssue) {
      return `VALIDATION ERROR in Printer Job Issue: Qty to issue (${issue.qty}) for Item "${issue.itemNo}" exceeds available cut panels (${availableToIssue}).`;
    }
  }

  // 4. Printer Receive Validation
  for (let idx = 0; idx < printerReceives.length; idx++) {
    const rec = printerReceives[idx];
    if (!rec.printerName || !rec.piNo || !rec.itemNo) continue;
    const currentTotal = Number(rec.qty || 0) +
      Number(rec.rejectionFabricator || 0) +
      Number(rec.rejectionFactory || 0);
    if (currentTotal <= 0) continue;

    // Total issued to this printer for this PI + Item
    const totalIssued = printerIssues
      .filter(i => i.printerName === rec.printerName && i.piNo === rec.piNo && i.itemNo === rec.itemNo)
      .reduce((sum, i) => sum + Number(i.qty || 0), 0);

    // Total already received from this printer (excluding current row)
    const totalReceivedOther = printerReceives
      .filter((r, rIdx) => rIdx !== idx && r.printerName === rec.printerName && r.piNo === rec.piNo && r.itemNo === rec.itemNo)
      .reduce((sum, r) => sum + Number(r.qty || 0) + Number(r.rejectionFabricator || 0) + Number(r.rejectionFactory || 0), 0);

    const availableToReceive = totalIssued - totalReceivedOther;

    if (currentTotal > availableToReceive) {
      return `VALIDATION ERROR in Printer Job Receive: Total received + rejected quantity (${currentTotal}) for Item "${rec.itemNo}" from Printer "${rec.printerName}" exceeds pending balance (${availableToReceive}).`;
    }
  }
  }

  // 5. Stitcher Issue Validation: Qty issued to stitcher cannot exceed printed received (or cut panels if printing = "No")
  const stitcherIssues = stitcherJobs.issues || [];
  const stitcherReceives = stitcherJobs.receives || [];
  if (data.stitcherJobs !== undefined) {
  for (let idx = 0; idx < stitcherIssues.length; idx++) {
    const issue = stitcherIssues[idx];
    if (!issue.piNo || !issue.itemNo || !issue.qty) continue;

    const matchingPi = pis.find(p => p.piNo === issue.piNo);
    const requiresPrinting = matchingPi
      ? matchingPi.products.some(pr => pr.itemNo === issue.itemNo && pr.printing === 'Yes')
      : true;

    let availableLimit = 0;
    if (requiresPrinting) {
      // Limit is total received from ALL printers for this PI + Item
      availableLimit = printerReceives
        .filter(r => r.piNo === issue.piNo && r.itemNo === issue.itemNo)
        .reduce((sum, r) => sum + Number(r.qty || 0), 0);
    } else {
      // Limit is total panels cut for this PI + Item
      availableLimit = cuttings
        .filter(c => c.piNo === issue.piNo)
        .flatMap(c => c.items || [])
        .filter(it => it.itemNo === issue.itemNo)
        .reduce((sum, it) => sum + Number(it.qty || 0), 0);
    }

    const totalIssuedOther = stitcherIssues
      .filter((i, iIdx) => iIdx !== idx && i.piNo === issue.piNo && i.itemNo === issue.itemNo)
      .reduce((sum, i) => sum + Number(i.qty || 0), 0);

    const availableToStitch = availableLimit - totalIssuedOther;
    if (Number(issue.qty) > availableToStitch) {
      const sourceName = requiresPrinting ? "printed panels received" : "panels cut";
      return `VALIDATION ERROR in Stitcher Job Issue: Qty to issue (${issue.qty}) for Item "${issue.itemNo}" exceeds available ${sourceName} (${availableToStitch}).`;
    }
  }

  // 6. Stitcher Receive Validation: Received qty + rejections cannot exceed stitcher issued qty
  for (let idx = 0; idx < stitcherReceives.length; idx++) {
    const rec = stitcherReceives[idx];
    if (!rec.fabricatorName || !rec.piNo || !rec.itemNo) continue;

    // Total issued to this fabricator for this PI + Item
    const totalIssued = stitcherIssues
      .filter(i => i.fabricatorName === rec.fabricatorName && i.piNo === rec.piNo && i.itemNo === rec.itemNo)
      .reduce((sum, i) => sum + Number(i.qty || 0), 0);

    // Total already received from this fabricator (excluding current row)
    const totalReceivedOther = stitcherReceives
      .filter((r, rIdx) => rIdx !== idx && r.fabricatorName === rec.fabricatorName && r.piNo === rec.piNo && r.itemNo === rec.itemNo)
      .reduce((sum, r) => sum + Number(r.qty || 0) + Number(r.rejectionFabricator || 0) + Number(r.rejectionFactory || 0), 0);

    const availableToReceive = totalIssued - totalReceivedOther;
    const currentTotal = Number(rec.qty) + Number(rec.rejectionFabricator || 0) + Number(rec.rejectionFactory || 0);

    if (currentTotal <= 0) continue;
    if (currentTotal > availableToReceive) {
      return `VALIDATION ERROR in Stitcher Job Receive: Total received + rejected quantity (${currentTotal}) for Item "${rec.itemNo}" from Fabricator "${rec.fabricatorName}" exceeds pending balance (${availableToReceive}).`;
    }
  }
  }

  // 7. Finishing & Packing Validation: Qty finished cannot exceed stitched received qty
  if (data.finishing !== undefined) {
  for (let idx = 0; idx < finishing.length; idx++) {
    const fNode = finishing[idx];
    if (!fNode.piNo || !fNode.itemNo || !fNode.qty) continue;

    // Total received from all stitchers
    const totalStitchReceived = stitcherReceives
      .filter(r => r.piNo === fNode.piNo && r.itemNo === fNode.itemNo)
      .reduce((sum, r) => sum + Number(r.qty || 0), 0);

    // Total already finished (excluding current row)
    const totalFinishedOther = finishing
      .filter((f, fIdx) => fIdx !== idx && f.piNo === fNode.piNo && f.itemNo === fNode.itemNo)
      .reduce((sum, f) => sum + Number(f.qty || 0) + Number(f.rejection || 0), 0);

    const availableToFinish = totalStitchReceived - totalFinishedOther;
    const currentTotal = Number(fNode.qty) + Number(fNode.rejection || 0);

    if (currentTotal > availableToFinish) {
      return `VALIDATION ERROR in Finishing: Total finished + rejected quantity (${currentTotal}) for Item "${fNode.itemNo}" under PI "${fNode.piNo}" exceeds available stitched received quantity (${availableToFinish}).`;
    }
  }
  }

  // 8. Shipment Validation: Shipped quantity cannot exceed finished and packed quantity
  if (data.shipments !== undefined) {
  for (let idx = 0; idx < shipments.length; idx++) {
    const ship = shipments[idx];
    if (!ship.piNo || !ship.itemNo || !ship.qty) continue;

    // Total finished & packed
    const totalFinished = finishing
      .filter(f => f.piNo === ship.piNo && f.itemNo === ship.itemNo)
      .reduce((sum, f) => sum + Number(f.qty || 0), 0);

    // Total already shipped (excluding current row)
    const totalShippedOther = shipments
      .filter((s, sIdx) => sIdx !== idx && s.piNo === ship.piNo && s.itemNo === ship.itemNo)
      .reduce((sum, s) => sum + Number(s.qty || 0), 0);

    const availableToShip = totalFinished - totalShippedOther;
    if (Number(ship.qty) > availableToShip) {
      return `VALIDATION ERROR in Shipment: Shipped quantity (${ship.qty}) for Item "${ship.itemNo}" under PI "${ship.piNo}" exceeds available packed quantity (${availableToShip}).`;
    }
  }
  }

  return null;
}

exports.getDbState = async (req, res) => {
  const companyId = req.user.companyId;
  try {
    const [
      pis, pos, receipts, cuttings, printerIssues, printerReceives,
      stitcherIssues, stitcherReceives, finishing, shipments,
      accessoryPos, accessoryReceipts
    ] = await Promise.all([
      PI.findAll({ where: { companyId }, include: [{ model: PIProduct, as: 'products' }] }),
      PO.findAll({ where: { companyId }, include: [{ model: POItem, as: 'items' }] }),
      Receipt.findAll({ where: { companyId }, include: [{ model: ReceiptItem, as: 'items' }] }),
      Cutting.findAll({ where: { companyId }, include: [{ model: CuttingItem, as: 'items' }] }),
      PrinterIssue.findAll({ where: { companyId } }),
      PrinterReceive.findAll({ where: { companyId } }),
      StitcherIssue.findAll({ where: { companyId } }),
      StitcherReceive.findAll({ where: { companyId } }),
      Finishing.findAll({ where: { companyId } }),
      Shipment.findAll({ where: { companyId } }),
      AccessoryPO.findAll({ where: { companyId }, include: [{ model: AccessoryPOItem, as: 'items' }] }),
      AccessoryReceipt.findAll({ where: { companyId }, include: [{ model: AccessoryReceiptItem, as: 'items' }] })
    ]);

    // Format identical to frontend defaultDb / mockDb structure
    const dbState = {
      pis: pis.map(p => p.toJSON()),
      pos: pos.map(p => p.toJSON()),
      receipts: receipts.map(r => r.toJSON()),
      cuttings: cuttings.map(c => c.toJSON()),
      printerJobs: {
        issues: printerIssues.map(i => i.toJSON()),
        receives: printerReceives.map(r => r.toJSON())
      },
      stitcherJobs: {
        issues: stitcherIssues.map(i => i.toJSON()),
        receives: stitcherReceives.map(r => r.toJSON())
      },
      finishing: finishing.map(f => f.toJSON()),
      shipments: shipments.map(s => s.toJSON()),
      accessoryPos: accessoryPos.map(p => p.toJSON()),
      accessoryReceipts: accessoryReceipts.map(r => r.toJSON())
    };

    res.json(dbState);
  } catch (err) {
    console.error('getDbState error:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.saveDbState = async (req, res) => {
  const companyId = req.user.companyId;
  const transaction = await sequelize.transaction();
  try {
    const data = req.body;

    // Run backend validations first
    const validationError = await validateDbState(data, companyId);
    if (validationError) {
      await transaction.rollback();
      return res.status(400).json({ error: validationError });
    }

    const {
      pis, pos, receipts, cuttings,
      accessoryPos, accessoryReceipts,
      printerJobs, stitcherJobs, finishing, shipments
    } = data;

    // 1. Sync PIs and PIProducts
    if (pis !== undefined) {
      const incomingPiIds = pis.map(p => p.id);
      await PI.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingPiIds } }, transaction });
      for (const p of pis) {
        const piData = { date: p.date, piNo: p.piNo, companyId };
if (p.id) piData.id = p.id;
await PI.upsert(piData, { transaction });
        await PIProduct.destroy({ where: { piId: p.id }, transaction });
        if (p.products && p.products.length > 0) {
          const productsToInsert = p.products.map(pr => ({
            piId: p.id,
            itemNo: pr.itemNo,
            description: pr.description,
            buyerName: pr.buyerName,
            qty: pr.qty,
            deliveryDate: pr.deliveryDate,
            printing: pr.printing
          }));
          await PIProduct.bulkCreate(productsToInsert, { transaction });
        }
      }
    }

    // 2. Sync POs and POItems
    if (pos !== undefined) {
      const incomingPoIds = pos.map(p => p.id);
      await PO.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingPoIds } }, transaction });
      for (const p of pos) {
        const poData = { date: p.date, supplier: p.supplier, poNo: p.poNo, companyId };
if (p.id) poData.id = p.id;
await PO.upsert(poData, { transaction });
        await POItem.destroy({ where: { poId: p.id }, transaction });
        if (p.items && p.items.length > 0) {
          const itemsToInsert = p.items.map(it => ({
            poId: p.id,
            name: it.name,
            color: it.color,
            qty: it.qty,
            unit: it.unit,
            rate: it.rate
          }));
          await POItem.bulkCreate(itemsToInsert, { transaction });
        }
      }
    }

    // 3. Sync Receipts and ReceiptItems
    if (receipts !== undefined) {
      const incomingReceiptIds = receipts.map(r => r.id);
      await Receipt.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingReceiptIds } }, transaction });
      for (const r of receipts) {
        const receiptData = { date: r.date, supplier: r.supplier, poId: r.poId || r.poNo || null, invoiceNo: r.invoiceNo || null, companyId };
if (r.id) receiptData.id = r.id;
await Receipt.upsert(receiptData, { transaction });

        await ReceiptItem.destroy({ where: { receiptId: r.id }, transaction });
        if (r.items && r.items.length > 0) {
          const itemsToInsert = r.items.map(it => ({
            receiptId: r.id,
            name: it.name,
            color: it.color,
            qty: it.qty,
            unit: it.unit,
            rate: it.rate === '' || it.rate === null || it.rate === undefined ? null : it.rate
          }));
          await ReceiptItem.bulkCreate(itemsToInsert, { transaction });
        }
      }
    }

    // 3b. Sync AccessoryPOs and AccessoryPOItems
    if (accessoryPos !== undefined) {
      const incomingPoIds = accessoryPos.map(p => p.id);
      await AccessoryPO.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingPoIds } }, transaction });
      for (const p of accessoryPos) {
        const accPoData = { date: p.date, supplier: p.supplier, poNo: p.poNo, companyId };
if (p.id) accPoData.id = p.id;
await AccessoryPO.upsert(accPoData, { transaction });
        await AccessoryPOItem.destroy({ where: { poId: p.id }, transaction });
        if (p.items && p.items.length > 0) {
          const itemsToInsert = p.items.map(it => ({
            poId: p.id,
            name: it.name,
            color: it.color,
            qty: it.qty,
            unit: it.unit,
            rate: it.rate
          }));
          await AccessoryPOItem.bulkCreate(itemsToInsert, { transaction });
        }
      }
    }

    // 3c. Sync AccessoryReceipts and AccessoryReceiptItems
    if (accessoryReceipts !== undefined) {
      const incomingReceiptIds = accessoryReceipts.map(r => r.id);
      await AccessoryReceipt.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingReceiptIds } }, transaction });
      for (const r of accessoryReceipts) {
        const accRecData = { date: r.date, supplier: r.supplier, poId: r.poId || r.poNo || null, invoiceNo: r.invoiceNo || null, companyId };
if (r.id) accRecData.id = r.id;
await AccessoryReceipt.upsert(accRecData, { transaction });

        await AccessoryReceiptItem.destroy({ where: { receiptId: r.id }, transaction });
        if (r.items && r.items.length > 0) {
          const itemsToInsert = r.items.map(it => ({
            receiptId: r.id,
            name: it.name,
            color: it.color,
            qty: it.qty,
            unit: it.unit,
            rate: it.rate === '' || it.rate === null || it.rate === undefined ? null : it.rate
          }));
          await AccessoryReceiptItem.bulkCreate(itemsToInsert, { transaction });
        }
      }
    }

    // 4. Sync Cuttings and CuttingItems
    if (cuttings !== undefined) {
      const incomingCuttingIds = cuttings.map(c => c.id);
      await Cutting.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingCuttingIds } }, transaction });
      for (const c of cuttings) {
        const cuttingData = { date: c.date, piNo: c.piNo, companyId };
if (c.id) cuttingData.id = c.id;
await Cutting.upsert(cuttingData, { transaction });
        await CuttingItem.destroy({ where: { cuttingId: c.id }, transaction });
        if (c.items && c.items.length > 0) {
          const itemsToInsert = c.items.map(it => ({
            cuttingId: c.id,
            cutterName: it.cutterName,
            itemNo: it.itemNo,
            qty: it.qty,
            rawMaterial: it.rawMaterial,
            rawMaterialColor: it.rawMaterialColor,
            rawMaterialUsed: it.rawMaterialUsed,
            rawMaterialRejection: it.rawMaterialRejection,
            billRec: it.billRec,
            billNo: it.billNo,
            billDate: it.billDate,
            billFile: it.billFile,
            remarks: it.remarks
          }));
          await CuttingItem.bulkCreate(itemsToInsert, { transaction });
        }
      }
    }

    // 5. Sync Printer Issues
    if (printerJobs !== undefined) {
      const printerIssues = printerJobs.issues || [];
      const incomingPrintIssueIds = printerIssues.map(i => i.id);
      await PrinterIssue.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingPrintIssueIds } }, transaction });
      for (const i of printerIssues) {
        const printerIssueData = {
          date: i.date,
          printerName: i.printerName,
          piNo: i.piNo,
          itemNo: i.itemNo,
          qty: i.qty,
          accessories: i.accessories,
          accessoriesQty: i.accessoriesQty,
          accessoriesColor: i.accessoriesColor,
          remarks: i.remarks,
          companyId
        };
        if (i.id) printerIssueData.id = i.id;
        await PrinterIssue.upsert(printerIssueData, { transaction });
      }

      // 6. Sync Printer Receives
      const printerReceives = printerJobs.receives || [];
      const incomingPrintRecIds = printerReceives.map(r => r.id);
      await PrinterReceive.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingPrintRecIds } }, transaction });
      for (const r of printerReceives) {
        const printerReceiveData = {
          date: r.date,
          printerName: r.printerName,
          piNo: r.piNo,
          itemNo: r.itemNo,
          qty: r.qty === '' || r.qty === null || r.qty === undefined ? 0 : Number(r.qty),
          rejectionFabricator: r.rejectionFabricator === '' || r.rejectionFabricator === null || r.rejectionFabricator === undefined ? 0 : Number(r.rejectionFabricator),
          rejectionFactory: r.rejectionFactory === '' || r.rejectionFactory === null || r.rejectionFactory === undefined ? 0 : Number(r.rejectionFactory),
          rejectionRemarks: r.rejectionRemarks,
          billRec: r.billRec,
          billNo: r.billNo,
          billDate: r.billDate,
          billFile: r.billFile,
          qcCheckedBy: r.qcCheckedBy,
          remarks: r.remarks,
          companyId
        };
        if (r.id) printerReceiveData.id = r.id;
        await PrinterReceive.upsert(printerReceiveData, { transaction });
      }
    }

    // 7. Sync Stitcher Issues
    if (stitcherJobs !== undefined) {
      const stitcherIssues = stitcherJobs.issues || [];
      const incomingStitchIssueIds = stitcherIssues.map(i => i.id);
      await StitcherIssue.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingStitchIssueIds } }, transaction });
      for (const i of stitcherIssues) {
        const stitcherIssueData = {
          date: i.date,
          fabricatorName: i.fabricatorName,
          piNo: i.piNo,
          itemNo: i.itemNo,
          qty: i.qty,
          accessories: i.accessories,
          accessoriesQty: i.accessoriesQty,
          accessoriesColor: i.accessoriesColor,
          remarks: i.remarks,
          companyId
        };
        if (i.id) stitcherIssueData.id = i.id;
        await StitcherIssue.upsert(stitcherIssueData, { transaction });
      }

      // 8. Sync Stitcher Receives
      const stitcherReceives = stitcherJobs.receives || [];
      const incomingStitchRecIds = stitcherReceives.map(r => r.id);
      await StitcherReceive.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingStitchRecIds } }, transaction });
      for (const r of stitcherReceives) {
        const stitcherReceiveData = {
          date: r.date,
          fabricatorName: r.fabricatorName,
          piNo: r.piNo,
          itemNo: r.itemNo,
          qty: r.qty === '' || r.qty === null || r.qty === undefined ? 0 : Number(r.qty),
          rejectionFabricator: r.rejectionFabricator === '' || r.rejectionFabricator === null || r.rejectionFabricator === undefined ? 0 : Number(r.rejectionFabricator),
          rejectionFactory: r.rejectionFactory === '' || r.rejectionFactory === null || r.rejectionFactory === undefined ? 0 : Number(r.rejectionFactory),
          rejectionRemarks: r.rejectionRemarks,
          billRec: r.billRec,
          billNo: r.billNo,
          billDate: r.billDate,
          billFile: r.billFile,
          qcCheckedBy: r.qcCheckedBy,
          remarks: r.remarks,
          companyId
        };
        if (r.id) stitcherReceiveData.id = r.id;
        await StitcherReceive.upsert(stitcherReceiveData, { transaction });
      }
    }

    // 9. Sync Finishing
    if (finishing !== undefined) {
      const incomingFinishingIds = finishing.map(f => f.id);
      await Finishing.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingFinishingIds } }, transaction });
      for (const f of finishing) {
        const finishingData = {
          date: f.date,
          jobworkerName: f.jobworkerName,
          piNo: f.piNo,
          itemNo: f.itemNo,
          qty: f.qty === '' || f.qty === null || f.qty === undefined ? 0 : Number(f.qty),
          rejection: f.rejection === '' || f.rejection === null || f.rejection === undefined ? 0 : Number(f.rejection),
          ctnDims: f.ctnDims,
          netWt: f.netWt === '' || f.netWt === null || f.netWt === undefined ? null : Number(f.netWt),
          grossWt: f.grossWt === '' || f.grossWt === null || f.grossWt === undefined ? null : Number(f.grossWt),
          pcsPerCtn: f.pcsPerCtn === '' || f.pcsPerCtn === null || f.pcsPerCtn === undefined ? null : Number(f.pcsPerCtn),
          volumeCbm: f.volumeCbm === '' || f.volumeCbm === null || f.volumeCbm === undefined ? null : Number(f.volumeCbm),
          billRec: f.billRec,
          billNo: f.billNo,
          billDate: f.billDate,
          billFile: f.billFile,
          qcCheckedBy: f.qcCheckedBy,
          remarks: f.remarks,
          companyId
        };
        if (f.id) finishingData.id = f.id;
        await Finishing.upsert(finishingData, { transaction });
      }
    }

    // 10. Sync Shipments
    if (shipments !== undefined) {
      const incomingShipmentIds = shipments.map(s => s.id);
      await Shipment.destroy({ where: { companyId, id: { [sequelize.Sequelize.Op.notIn]: incomingShipmentIds } }, transaction });
      for (const s of shipments) {
        const shipmentData = {
          date: s.date,
          invNo: s.invNo,
          party: s.party,
          piNo: s.piNo,
          itemNo: s.itemNo,
          qty: s.qty,
          companyId
        };
        if (s.id) shipmentData.id = s.id;
        await Shipment.upsert(shipmentData, { transaction });
      }
    }

    await transaction.commit();
    res.json({ success: true });
  } catch (err) {
    await transaction.rollback();
    console.error('saveDbState error:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.getTableData = async (req, res) => {
  const companyId = req.user.companyId;
  const { table } = req.params;
  try {
    let data;
    switch (table) {
      case 'pis':
        data = await PI.findAll({ where: { companyId }, include: [{ model: PIProduct, as: 'products' }] });
        break;
      case 'pos':
        data = await PO.findAll({ where: { companyId }, include: [{ model: POItem, as: 'items' }] });
        break;
      case 'receipts':
        data = await Receipt.findAll({ where: { companyId }, include: [{ model: ReceiptItem, as: 'items' }] });
        break;
      case 'cuttings':
        data = await Cutting.findAll({ where: { companyId }, include: [{ model: CuttingItem, as: 'items' }] });
        break;
      case 'printerJobs':
        const [pIssues, pReceives] = await Promise.all([
          PrinterIssue.findAll({ where: { companyId } }),
          PrinterReceive.findAll({ where: { companyId } })
        ]);
        data = { issues: pIssues, receives: pReceives };
        break;
      case 'stitcherJobs':
        const [sIssues, sReceives] = await Promise.all([
          StitcherIssue.findAll({ where: { companyId } }),
          StitcherReceive.findAll({ where: { companyId } })
        ]);
        data = { issues: sIssues, receives: sReceives };
        break;
      case 'finishing':
        data = await Finishing.findAll({ where: { companyId } });
        break;
      case 'shipments':
        data = await Shipment.findAll({ where: { companyId } });
        break;
      case 'accessoryPos':
        data = await AccessoryPO.findAll({ where: { companyId }, include: [{ model: AccessoryPOItem, as: 'items' }] });
        break;
      case 'accessoryReceipts':
        data = await AccessoryReceipt.findAll({ where: { companyId }, include: [{ model: AccessoryReceiptItem, as: 'items' }] });
        break;
      default:
        return res.status(400).json({ error: 'Invalid table name' });
    }
    res.json(data);
  } catch (err) {
    console.error('getTableData error:', err);
    res.status(500).json({ error: err.message });
  }
};
