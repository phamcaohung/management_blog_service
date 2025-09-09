export const lookupUser = () => ([
    {
        $lookup: {
            from: "users",
            localField: "user",
            foreignField: "_id",
            as: "user"
        }
    },
    {
        $unwind: {
            path: "$user",
            preserveNullAndEmptyArrays: true
        }
    }
])

export const lookupComment = () => ([
    {
        $lookup: {
            from: "comments",
            localField: "comments",
            foreignField: "_id",
            as: "comments",
            pipeline: [
                ...lookupUser(),
                {
                    $project: {
                        content: 1,
                        createdAt: 1,
                        "user.name": 1,
                        "user.avatar": 1,
                        "user._id": 1
                    }
                }
            ]
        }
    }
])

export const lookupReaction = () => ([
    {
        $lookup: {
            from: "reactions",
            localField: "reactions",
            foreignField: "_id",
            as: "reactions",
            pipeline: [
                ...lookupUser(),
                {
                    $project: {
                        reaction: 1,
                        createdAt: 1,
                        "user.name": 1,
                        "user.avatar": 1,
                        "user._id": 1
                    }
                }
            ]
        }
    }
])

export const lookupBlog = () => ([
    {
        $lookup: {
            from: "blogs",
            localField: "blog",
            foreignField: "_id",
            as: "blog"
        }
    },
    {
        $unwind: {
            path: "$blog",
            preserveNullAndEmptyArrays: true
        }
    }
])

export const project = () => ([
    {
        $project: {
            content: 1,
            fileUrl: 1,
            fileType: 1,
            comments: 1,
            reactions: 1,
            createdAt: 1,
            "user.name": 1,
            "user.avatar": 1,
            "user._id": 1,
        }
    }
])