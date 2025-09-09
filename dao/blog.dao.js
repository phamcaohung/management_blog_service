import { ObjectId } from "mongodb"
import { lookupComment, lookupReaction, lookupUser, project } from "./pipeline.js"

let blogsCollection

export default class blogsDAO {
    static async injectDB(conn) {
        if (blogsCollection)
            return
        try {
            blogsCollection = await conn.db(process.env.DATABASE_NAME).collection("blogs")
            await blogsCollection.createIndex({ content: "text" })
        } catch (e) {
            console.error(`Unable to establish collection handles: ${e}`)
        }
    }

    static async createBlog(data) {
        try {
            const result = await blogsCollection.insertOne(data)
            return result.insertedId
        } catch (e) {
            throw new Error("Error Create Blogs: " + e)
        }
    }

    static async updateBlog(id, data) {
        try {
            return await blogsCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: data }
            )
        } catch (e) {
            throw new Error("Error Update Blogs: " + e)
        }
    }

    static async findById(id) {
        try {
            const pipeline = []
            pipeline.push(
                { $match: { _id: new ObjectId(id) } },
                ...lookupUser(),
                {
                    $lookup: {
                        from: "comments",
                        localField: "comments",
                        foreignField: "_id",
                        as: "comments",
                    }
                },
                {
                    $lookup: {
                        from: "reactions",
                        localField: "reactions",
                        foreignField: "_id",
                        as: "reactions",
                    }
                },
                ...project()
            )
            const result = await blogsCollection.aggregate(pipeline).toArray()
            return result[0]
        } catch (e) {
            throw new Error("Error Get Blogs: " + e)
        }
    }

    static async countBlogs() {
        try {
            return await blogsCollection.countDocuments({})
        } catch (e) {
            throw new Error("Error Count Blogs: " + e)
        }
    }

    static async deleteBlogById(id) {
        try {
            return await blogsCollection.deleteOne({ _id: new ObjectId(id) })
        } catch (e) {
            throw new Error("Error Delete Blogs: " + e)
        }
    }

    static async getBlogs(content, skip, limit) {
        try {
            const pipeline = []
            if (content) {
                pipeline.push({
                    $match: { content: { $regex: content.trim(), $options: 'i' } }
                })
            }
            pipeline.push(
                { $sort: { createdAt: -1 } },
                { $skip: parseInt(skip) },
                { $limit: parseInt(limit) },
                ...lookupUser(),
                ...lookupComment(),
                ...lookupReaction(),
                ...project()
            )
            return await blogsCollection.aggregate(pipeline).toArray()
        } catch (e) {
            throw new Error("Error Get Blogs: " + e)
        }
    }

    static async getBlogById(userId, last30Days) {
        try {
            const pipeline = []
            pipeline.push(
                {
                    $match: {
                        user: new ObjectId(userId),
                        createdAt: { $gte: last30Days }
                    }
                },
                {
                    $sort: { createdAt: -1 }
                },
                ...lookupUser(),
                ...lookupComment(),
                ...lookupReaction(),
                ...project()
            )
            return await blogsCollection.aggregate(pipeline).toArray()
        } catch (e) {
            throw new Error("Error Get Blogs: " + e)
        }
    }

    static async addCommentToBlog(blogId, commentId) {
        try {
            return await blogsCollection.findOneAndUpdate(
                { _id: new ObjectId(blogId) },
                { $addToSet: { comments: new ObjectId(commentId) } }
            )
        } catch (e) {
            throw new Error("Error Add Comment To Blog: " + e)
        }
    }

    static async removeCommentFromBlog(blogId, commentId) {
        try {
            return await blogsCollection.updateOne(
                { _id: new ObjectId(blogId) },
                { $pull: { comments: new ObjectId(commentId) } }
            )
        } catch (e) {
            throw new Error("Error Remove Comment From Blog: " + e)
        }
    }

    static async addReactionToBlog(blogId, reactionId) {
        try {
            return await blogsCollection.findOneAndUpdate(
                { _id: new ObjectId(blogId) },
                { $addToSet: { reactions: new ObjectId(reactionId) } },
                { returnDocument: "after" }
            )
        } catch (e) {
            throw new Error("Error Add Reaction To Blog: " + e)
        }
    }

    static async removeReactionFromBlog(blogId, reactionId) {
        try {
            return await blogsCollection.updateOne(
                { _id: new ObjectId(blogId) },
                { $pull: { reactions: new ObjectId(reactionId) } }
            )
        } catch (e) {
            throw new Error("Error Remove Reaction To Blog: " + e)
        }
    }

    static async getBlogsFollowing(content, skip, limit, followingIds) {
        try {
            const pipeline = []
            pipeline.push(
                {
                    $match: { user: { $in: followingIds.map(id => new ObjectId(id)) }}
                },
                { $sort: { createdAt: -1 } },
                { $skip: parseInt(skip) },
                { $limit: parseInt(limit) },
                ...lookupUser()
            )

            if (content) {
                pipeline.push({
                    $match: { content: { $regex: content.trim(), $options: 'i' } }
                })
            }

            pipeline.push(
                ...lookupComment(),
                ...lookupReaction(),
                ...project()
            )

            return await blogsCollection.aggregate(pipeline).toArray()
        } catch (e) {
            throw new Error("Error Get Blog Following: " + e)
        }
    }
}

