import { ObjectId } from "mongodb"
import { lookupBlog, lookupUser } from "./pipeline.js"

let savedCollection

export default class savedDAO {
    static async injectDB(conn) {
        if (savedCollection)
            return
        try {
            savedCollection = await conn.db(process.env.DATABASE_NAME).collection("saved")
        } catch (e) {
            console.error(`Unable to establish collection handles: ${e}`)
        }
    }

    static async savedBlog(data) {
        try {
            const result = await savedCollection.insertOne(data)
            return result.insertedId
        } catch (e) {
            throw new Error("Error Save Blog: " + e)
        }
    }

    static async unSavedBlog(data) {
        try {
            const result = await savedCollection.findOneAndDelete(data)
            return result._id
        } catch (e) {
            throw new Error("Error UnSave Blog: " + e)
        }
    }

    static async findListSaved(userId) {
        try {
            return await savedCollection.aggregate([
                { $match: { user: new ObjectId(userId) } },
                ...lookupBlog(),
                {
                    $project: {
                        _id: 1,
                        createdAt: 1,
                        "blog._id": 1
                    }
                }
            ]).toArray()
        } catch (e) {
            throw new Error("Error Find List Save Blog: " + e)
        }
    }

    static async findSavedBlog(userId, content, user) {
        try {
            const pipeline = [
                { $match: { user: new ObjectId(userId) } },
                ...lookupBlog(),
                {
                    $lookup: {
                        from: "users",
                        localField: "blog.user",
                        foreignField: "_id",
                        as: "userInfo"
                    }
                },
                {
                    $unwind: {
                        path: "$userInfo",
                        preserveNullAndEmptyArrays: true
                    }
                },
            ]


            if (content) {
                pipeline.push({
                    $match: {
                        "blog.content": { $regex: content.trim(), $options: "i" }
                    }
                })
            }

            if (user) {
                pipeline.push({
                    $match: {
                        "userInfo.name": { $regex: user.trim(), $options: "i" }
                    }
                })
            }

            pipeline.push(
                {
                    $project: {
                        _id: 1,
                        createdAt: 1,
                        "blog._id": 1,
                        "blog.content": 1,
                        "blog.fileUrl": 1,
                        "blog.user": {
                            name: "$userInfo.name",
                            avatar: "$userInfo.avatar"
                        }
                    }
                }
            )
            return await savedCollection.aggregate(pipeline).toArray()
        } catch (e) {
            throw new Error("Error Find List Save Blog: " + e)
        }
    }

    static async deleteBlogById(blogId) {
        try {
            return await savedCollection.deleteOne({ blog: new ObjectId(blogId) })
        } catch (e) {
            throw new Error("Error Delete Blog: " + e)
        }
    }
}