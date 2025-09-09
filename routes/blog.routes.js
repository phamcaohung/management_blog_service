import express from 'express'
import blogsController from '../controller/blog.controller.js'
import commentsController from '../controller/comment.controller.js'
import reactionController from '../controller/reaction.controller.js'
import { fileUpload } from '../middlewares/post/fileUpload.js'
import { decodeToken } from '../middlewares/auth/decodeToken.js'
import passport from 'passport'
import savedController from '../controller/saved.controller.js'


const router = express.Router()
const requireAuth = passport.authenticate("jwt", { session: false }, null)
router.use(requireAuth, decodeToken)

router.route("/create").post(fileUpload, blogsController.createBlog)

router.route("/update/:id").put(fileUpload, blogsController.updateBlog)

router.delete("/delete/:id", blogsController.deleteBlog)

router.get("/", blogsController.getBlogs)

router.get("/save", blogsController.getSavedBlogs)

router.get("/following", blogsController.getBlogsFollowing)

router.patch("/:id/save", savedController.saveBlogs) 

router.patch("/:id/un-save", savedController.unSaveBlogs) 

router.post("/:id/comment", commentsController.addComment)

router.delete("/:id/comment/:commentId", commentsController.deleteComment)

router.post("/:id/reaction", reactionController.addReaction)

router.delete("/:id/unreaction", reactionController.removeReation)

router.get("/:id", blogsController.getBlog)

export default router