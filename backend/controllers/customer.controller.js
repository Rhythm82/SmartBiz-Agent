import {
  listCustomersForOwner,
  getCustomerDetails, // ✅ import the service function
} from "../services/customer.service.js";

export const listCustomers = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ ok: false, message: "Unauthorized" });

    const customers = await listCustomersForOwner({ ownerId });
    return res.json({ ok: true, customers });
  } catch (err) {
    console.error("listCustomers error:", err);
    return res.status(500).json({ ok: false, message: "Failed to load customers." });
  }
};

export const getCustomerDetailsController = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ ok: false, message: "Unauthorized" });

    const { id } = req.params;
    const { from, to } = req.query;

    const data = await getCustomerDetails({
      ownerId,
      customerId: id,
      from,
      to,
    });

    return res.json({ ok: true, ...data });
  } catch (err) {
    console.error("getCustomerDetailsController error:", err);
    return res.status(err.statusCode || 500).json({
      ok: false,
      message: err.message || "Something went wrong",
    });
  }
};
