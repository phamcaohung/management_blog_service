import jwt from "jsonwebtoken"
import adminDAO from "../../dao/admin.dao.js";

export const AdminAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization.split(" ")[1];
        const decoded = jwt.verify(token, process.env.SECRET);

        const admin = await adminDAO.findAdminById(decoded.id);

        if (admin) {
            next();
        } else {
            res.status(401).json({ message: "Unauthorized" });
        }
    } catch (error) {
        res.status(401).json({ message: "Unauthorized" });
    }
}