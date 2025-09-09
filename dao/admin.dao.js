import { ObjectId } from "mongodb"
import { lookupComment, lookupReaction, lookupUser, project } from "./pipeline.js"


let adminCollection, userCollection, blogCollection

export default class adminDAO {
    static async injectDB(conn) {
        if (adminCollection)
            return
        try {
            adminCollection = await conn.db(process.env.DATABASE_NAME).collection("admin")
            userCollection = await conn.db(process.env.DATABASE_NAME).collection("users")
            blogCollection = await conn.db(process.env.DATABASE_NAME).collection("blogs")
        } catch (e) {
            console.error(`Unable to establish collection handles: ${e}`)
        }
    }

    static async findAdminByUsername(username) {
        try {
            return await adminCollection.findOne({ username: username })
        } catch (e) {
            throw new Error("Error Find Admin: " + e)
        }
    }

    static async findAdminById(id) {
        try {
            return await adminCollection.findOne({ _id: new ObjectId(id) })
        } catch (e) {
            throw new Error("Error Find Admin By Id: " + e)
        }
    }

    static async getUsers(name, email, skip, limit) {
        try {
            const pipeline = []
            if (name) {
                pipeline.push({
                    $match: { name: { $regex: name.trim(), $options: 'i' } }
                })
            }

            if (email) {
                pipeline.push({
                    $match: { email: { $regex: email.trim(), $options: 'i' } }
                })
            }

            pipeline.push(
                { $sort: { createdAt: -1 } },
                { $skip: parseInt(skip) },
                { $limit: parseInt(limit) },
                {
                    $project: {
                        password: 0
                    }
                }
            )

            return await userCollection.aggregate(pipeline).toArray()

            // const query = {}
            // if (name)
            //     query.name = { $regex: name.trim(), $options: "i" }
            // if (email)
            //     query.email = { $regex: email.trim(), $options: "i" }

            // return await userCollection.find(
            //     query,
            //     { projection: { password: 0 } }
            // ).toArray()
        } catch (e) {
            throw new Error("Error Get Users: " + e)
        }
    }

    static async getCountBlogs(userIds) {
        try {
            return await blogCollection.aggregate([
                { $match: { user: { $in: userIds } } },
                { $group: { _id: "$user", blogCount: { $sum: 1 } } }
            ]).toArray()
        } catch (e) {
            throw new Error("Error Get Blogs: " + e)
        }
    }

    static async getBlogs(content, skip, limit, user) {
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
                ...lookupUser()
            )

            if (user) {
                pipeline.push({
                    $match: {
                        "user.name": { $regex: user.trim(), $options: "i" }
                    }
                })
            }

            pipeline.push(
                ...lookupComment(),
                ...lookupReaction(),
                ...project()
            )
            return await blogCollection.aggregate(pipeline).toArray()
        } catch (e) {
            throw new Error("Error Get Blogs: " + e)
        }
    }

    static async countBlogs() {
        try {
            return await blogCollection.countDocuments({})
        } catch (e) {
            throw new Error("Error Get Count Blogs: " + e)
        }
    }

    static async deleteUser(id) {
        try {
            return await userCollection.deleteOne({ _id: new ObjectId(id) })
        } catch (e) {
            throw new Error("Error Delete Users: " + e)
        }
    }

    static async findBlogByUser(userId) {
        try {
            const pipeline = []
            pipeline.push(
                {
                    $match: {
                        user: new ObjectId(userId),
                    }
                },
                ...lookupUser(),
                ...lookupComment(),
                ...lookupReaction(),
                ...project()
            )

            return await blogCollection.aggregate(pipeline).toArray()
        } catch (e) {
            throw new Error("Error Find Blog By Users: " + e)
        }
    }
}