import relationshipDAO from "../dao/relationship.dao.js"
import usersDAO from "../dao/user.dao.js"
import Relationship from "../model/relationship.model.js"
import { ObjectId } from "mongodb"


export default class relationshipController {
    static async followUser(req, res) {
        try {
            const userId = req.userId
            const followingId = req.params.id

            const data = new Relationship({
                follower: new ObjectId(userId),
                following: new ObjectId(followingId)
            })

            await relationshipDAO.create(data)

            await Promise.all([
                usersDAO.followingById(userId, followingId),
                usersDAO.followerById(userId, followingId)
            ])

            const following = await usersDAO.findFollowingByUser(userId)
            
            res.status(200).json(following)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }

    static async unfollowUser(req, res) {
        try {
            const userId = req.userId;

            const followingId = req.params.id;
            
            await Promise.all([
                usersDAO.unfollowingById(userId, followingId),
                usersDAO.unfollowerById(userId, followingId)
            ])

            const data = {
                follower: new Object(userId),
                following: new Object(followingId)
            }

            await relationshipDAO.delete(data)
            const following = await usersDAO.findFollowingByUser(userId)
  
            res.status(200).json(following)
        } catch (e) {
            res.status(500).json({ error: e.message })
        }
    }
}