import adminDAO from "../dao/admin.dao.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import usersDAO from "../dao/user.dao.js"
import dayjs from "dayjs"
import { formatBlogs } from "../utils/formatData.js"
import blogsDAO from "../dao/blog.dao.js"
import path from 'path'
import fs from "fs";
import { fileURLToPath } from "url";
import { promisify } from "util";
import commentsDAO from "../dao/comment.dao.js"
import savedDAO from "../dao/saved.dao.js"


export default class adminController {
    static async signin(req, res) {
        try {
            const { username, password } = req.body

            const existingAdmin = await adminDAO.findAdminByUsername(username)

            if (!existingAdmin)
                return res.status(404).json({ message: "Invalid Username" })

            const isPasswordCorrect = await bcrypt.compare(
                password,
                existingAdmin.password
            )

            if (!isPasswordCorrect)
                return res.status(404).json({ message: "Invalid Password" })

            const data = {
                id: existingAdmin._id,
                username: existingAdmin.username
            }

            const token = jwt.sign(data, process.env.SECRET, {
                expiresIn: "6h"
            })

            res.status(200).json({
                token,
                tokenUpdatedAt: new Date().toLocaleString(),
                admin: {
                    _id: existingAdmin._id,
                    username: existingAdmin.username
                }
            })
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async getUsers(req, res) {
        try {
            const { limit = 10, skip = 0, name, email } = req.query
            const users = await adminDAO.getUsers(name, email, skip, limit)
            const userIds = users.map(item => item._id)
            const blogs = await adminDAO.getCountBlogs(userIds)
            const data = users.map((item) => {
                const blogInfo = blogs.find(x => x._id.toString() === item._id.toString())
                return {
                    ...item,
                    createdAt: dayjs(item.createdAt).format("D MMM YYYY"),
                    saveBlog: item.saveBlog.length,
                    followers: item.followers.length,
                    following: item.following.length,
                    blogs: blogInfo ? blogInfo.blogCount : 0
                }
            })
            res.status(200).json(data)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async getBlogs(req, res) {
        try {
            const { limit = 10, skip = 0, content, user } = req.query

            const blogs = await adminDAO.getBlogs(content, skip, limit, user)

            const formattedBlogs = formatBlogs(blogs, "")

            const totalBlogs = await adminDAO.countBlogs()

            res.status(200).json({
                formattedBlogs,
                totalBlogs,
            })
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async deleteBlog(req, res) {
        try {
            const id = req.params.id
            const blog = await blogsDAO.findById(id)

            const __filename = fileURLToPath(import.meta.url)
            const __dirname = path.dirname(__filename)

            if (blog.fileUrl) {
                const filename = path.basename(blog.fileUrl)
                try {
                    await promisify(fs.unlink)(
                        path.join(__dirname, "../assets/userFiles", filename)
                    )
                } catch (e) {
                    console.log(e.message);
                }
            }

            if (blog.comments && blog.comments.length > 0)
                await commentsDAO.deleteComments(blog.comments)

            await usersDAO.deleteSaveBlog(id)

            await savedDAO.deleteBlogById(id)

            await blogsDAO.deleteBlogById(id)

            res.status(200).json(id)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async deleteUser(req, res) {
        try {
            const id = req.params.id

            const blogs = await adminDAO.findBlogByUser(id)

            const __filename = fileURLToPath(import.meta.url)
            const __dirname = path.dirname(__filename)

            if (blogs.user.avatar) {
                const filename = path.basename(blogs.user.avatar)
                try {
                    await promisify(fs.unlink)(
                        path.join(__dirname, "../assets/userAvatars", filename)
                    )
                } catch (e) {
                    console.log("Error Delete Avatar User: ", e.message);
                }
            }

            const task = blogs.map(async (item) => {
                if (item.fileUrl) {
                    const filename = path.basename(item.fileUrl)
                    try {
                        await promisify(fs.unlink)(
                            path.join(__dirname, "../assets/userFiles", filename)
                        )
                    } catch (e) {
                        console.log("Error Delete Image Blog: ", e.message);
                    }
                }

                if (item.comments && item.comments.length > 0)
                    await commentsDAO.deleteComments(item.comments)

                await usersDAO.deleteSaveBlog(item._id)

                await savedDAO.deleteBlogById(item._id)

                await blogsDAO.deleteBlogById(item._id)
            })

            await Promise.allSettled(task)

            await adminDAO.deleteUser(id)

            res.status(200).json(id)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }
}

