/* eslint-disable react/no-unknown-property */
import './index.css'
import Cookies from 'js-cookie'
import {Component} from 'react'
import Loader from 'react-loader-spinner'
import SearchContext from '../../context/SearchContext'
import UserPostItem from '../UserPostItem'
import UserPostSearchItem from '../UserPostSearchItem'

const apiStatusConstants = {
  initial: 'INITIAL',
  success: 'SUCCESS',
  failure: 'FAILURE',
  inProgress: 'IN_PROGRESS',
}

class UserPosts extends Component {
  constructor(props) {
    super(props)

    this.state = {
      apiStatus: apiStatusConstants.initial,
      postsData: [],
      searchPosts: props.searchPosts,
    }
  }

  static getDerivedStateFromProps(props, state) {
    if (props.searchPosts !== state.searchPosts) {
      return {
        searchPosts: props.searchPosts,
      }
    }
    return null
  }

  componentDidMount() {
    this.getUserPosts()
  }

  getUserPosts = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})

    try {
      const jwtToken = Cookies.get('jwt_token')
      const apiUrl = 'https://apis.ccbp.in/insta-share/posts'

      const options = {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
        method: 'GET',
      }

      const response = await fetch(apiUrl, options)

      if (response.ok) {
        const data = await response.json()

        const updatedData = data.posts.map(eachPost => ({
          postId: eachPost.post_id,
          createdAt: eachPost.created_at,
          likesCount: eachPost.likes_count,
          comments: eachPost.comments,
          userId: eachPost.user_id,
          profilePic: eachPost.profile_pic,
          userName: eachPost.user_name,
          postCaption: eachPost.post_details.caption,
          postImage: eachPost.post_details.image_url,
        }))

        this.setState({
          postsData: updatedData,
          apiStatus: apiStatusConstants.success,
        })
      } else {
        this.setState({apiStatus: apiStatusConstants.failure})
      }
    } catch (error) {
      this.setState({apiStatus: apiStatusConstants.failure})
    }
  }

  renderLoadingView = () => (
    <div className="user-story-loader-container" testid="loader">
      <Loader type="TailSpin" color="#4094EF" height={50} width={50} />
    </div>
  )

  renderFailureView = () => (
    <div className="failure_view_container">
      <img
        className="failure_img"
        src="https://res.cloudinary.com/t6xzeqcs/image/upload/v1796624909/alert-triangle.png"
        alt="failure view"
      />
      <p className="failure_heading">Something went wrong. Please try again</p>
      <button
        onClick={this.getUserPosts}
        type="button"
        className="failure-button"
      >
        Try again
      </button>
    </div>
  )

  noSearchResults = () => (
    <div className="no-results-container">
      <img
        className="no-results-img"
        src="https://res.cloudinary.com/t6xzeqcs/image/upload/v1796625044/Group.png"
        alt="search not found"
      />
      <h1 className="no-results-heading">Search Not Found</h1>
      <p className="no-results-para">Try different keyword or search again</p>
    </div>
  )

  initiatePostLikeApi = async (postId, likeStatus) => {
    const {postsData} = this.state
    const jwtToken = Cookies.get('jwt_token')

    const likeDetails = {
      like_status: likeStatus,
    }

    const apiUrl = `https://apis.ccbp.in/insta-share/posts/${postId}/like`

    const options = {
      headers: {
        Authorization: `Bearer ${jwtToken}`,
      },
      method: 'POST',
      body: JSON.stringify(likeDetails),
    }

    try {
      const response = await fetch(apiUrl, options)
      const data = await response.json()

      if (response.ok) {
        const userPostsData = postsData.map(eachObject => {
          if (eachObject.postId === postId) {
            return {
              ...eachObject,
              message: data.message,
              likesCount: likeStatus
                ? eachObject.likesCount + 1
                : eachObject.likesCount - 1,
            }
          }

          return eachObject
        })

        this.setState({postsData: userPostsData})
      }
    } catch (error) {
      // Keep the existing posts if the like request fails.
    }
  }

  renderSuccessView = () => {
    const {postsData} = this.state

    return (
      <ul className="posts_list_container">
        {postsData.map(eachPost => (
          <UserPostItem
            initiatePostLikeApi={this.initiatePostLikeApi}
            eachPost={eachPost}
            key={eachPost.postId}
          />
        ))}
      </ul>
    )
  }

  renderSearchPosts = initiateSearchPostLikeApi => {
    const {searchPosts} = this.state

    return (
      <ul className="posts_list_container">
        <h1 className="searchResultsHeading">Search Results</h1>
        {searchPosts.map(eachPost => (
          <UserPostSearchItem
            initiateSearchPostLikeApi={initiateSearchPostLikeApi}
            eachPost={eachPost}
            key={eachPost.postId}
          />
        ))}
      </ul>
    )
  }

  renderConditionForSearchResults = (
    isFailure,
    isSearchButtonClicked,
    initiateSearchPostLikeApi,
  ) => {
    const {searchPosts} = this.state

    if (!isFailure && isSearchButtonClicked) {
      if (searchPosts.length > 0) {
        return this.renderSearchPosts(initiateSearchPostLikeApi)
      }

      return this.noSearchResults()
    }

    return null
  }

  renderUserPosts = () => {
    const {apiStatus} = this.state

    switch (apiStatus) {
      case apiStatusConstants.inProgress:
        return this.renderLoadingView()
      case apiStatusConstants.failure:
        return this.renderFailureView()
      case apiStatusConstants.success:
        return this.renderSuccessView()
      default:
        return null
    }
  }

  render() {
    return (
      <SearchContext.Consumer>
        {value => {
          const {
            searchText,
            isSearchButtonClicked,
            setLoading,
            isFailure,
            initiateSearchPostLikeApi,
          } = value

          return (
            <div className="posts-container">
              {searchText === '' && this.renderUserPosts()}

              {setLoading && this.renderLoadingView()}

              {this.renderConditionForSearchResults(
                isFailure,
                isSearchButtonClicked,
                initiateSearchPostLikeApi,
              )}

              {isFailure && this.renderFailureView()}
            </div>
          )
        }}
      </SearchContext.Consumer>
    )
  }
}

export default UserPosts
