import Record from "../models/record.model.js";

export async function createRecord(req, res, next) {
  try {
    const { type, inputData, aiResult } = req.body;
    const record = await Record.create({
       user: req.user._id,
       // req.user._id gives us the logged-in user's MongoDB ID.
        type,
         inputData,
         aiResult 
        });
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
}

export async function fetchMyRecords(req, res, next) {
  try {
    const records = await Record.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json({ records });// without current user info, just the records basically array of records
  } catch (err) {
    next(err);
  }
}
