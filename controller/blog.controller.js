import dayjs from "dayjs";
import blogsDAO from "../dao/blog.dao.js";
import path from 'path'
import fs from "fs";
import commentsDAO from "../dao/comment.dao.js";
import usersDAO from "../dao/user.dao.js";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import advancedFormat from "dayjs/plugin/advancedFormat.js";
import relativeTime from "dayjs/plugin/relativeTime.js"
import { ObjectId } from "mongodb"
import Blog from "../model/blog.model.js";
import { formatBlogs } from "../utils/formatData.js";
import savedDAO from "../dao/saved.dao.js";
import { fileURLToPath } from "url";
import { promisify } from "util";


dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(advancedFormat)
dayjs.extend(relativeTime)

export default class blogController {
    static async createBlog(req, res) {
        try {
            const { content } = req.body
            const { userId, fileUrl, fileType } = req

            const newBlog = new Blog({
                content: content,
                fileUrl: fileUrl ? fileUrl : null,
                fileType: fileType ? fileType : null,
                user: new ObjectId(userId)
            })

            const blogId = await blogsDAO.createBlog(newBlog)
            const blog = await blogsDAO.findById(blogId)

            blog.createdAt = dayjs(blog.createdAt).fromNow()

            res.json(blog)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async deleteBlog(req, res) {
        try {
            const id = req.params.id;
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

    static async getBlogs(req, res) {
        try {
            const userId = req.userId;
            const { limit = 10, skip = 0, content } = req.query

            const blogs = await blogsDAO.getBlogs(content, skip, limit)

            const formattedBlogs = formatBlogs(blogs, userId)

            const totalBlogs = await blogsDAO.countBlogs()

            res.status(200).json({
                formattedBlogs,
                totalBlogs,
            })
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async getBlog(req, res) {
        try {
            const blogId = req.params.id
            const blog = await blogsDAO.findById(blogId)
            blog.createdAt = dayjs(blog.createdAt).fromNow()

            res.status(200).json(blog)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async getSavedBlogs(req, res) {
        try {
            const userId = req.userId
            const { content, user } = req.query
            const savedBlog = await savedDAO.findSavedBlog(userId, content, user)

            const data = savedBlog.map((item) => ({
                ...item,
                createdAt: dayjs(savedBlog.createdAt).format("D MMM YYYY")
            }))
            res.status(200).json(data)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async getBlogsFollowing(req, res) {
        try {
            const userId = req.userId
            const { limit = 10, skip = 0, content } = req.query

            const followingIds = await usersDAO.findFollowingByUser(userId)
            const data = await blogsDAO.getBlogsFollowing(content, skip, limit, followingIds)
            const formattedBlogs = formatBlogs(data, userId)

            res.status(200).json(formattedBlogs)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async updateBlog(req, res) {
        try {
            const { content } = req.body
            const blogId = req.params.id
            const { fileUrl, fileType } = req

            const blog = await blogsDAO.findById(blogId)

            const data = {
                content: content ?? blog.content,
                fileUrl: fileUrl,
                fileType: fileType
            }
            await blogsDAO.updateBlog(blogId, data)

            const updatedBlog = await blogsDAO.findById(blogId)
            updatedBlog.createdAt = dayjs(updatedBlog.createdAt).fromNow()

            res.json(updatedBlog)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }
}

