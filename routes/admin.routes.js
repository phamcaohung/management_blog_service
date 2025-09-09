import express from 'express'
import adminController from '../controller/admin.controller.js'
import { AdminAuth } from '../middlewares/auth/adminAuth.js'
import userController from '../controller/user.controller.js'



const router = express.Router()

router.post("/signin", adminController.signin)

router.use(AdminAuth)

router.get("/users", adminController.getUsers)

router.get("/blogs", adminController.getBlogs)

router.delete("/blogs/:id", adminController.deleteBlog)

router.delete("/users/:id", adminController.deleteUser)

export default router