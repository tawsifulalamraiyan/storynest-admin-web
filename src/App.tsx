import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  BookOpen,
  Upload,
  X,
  Check,
  Image,
} from "lucide-react";

type Story = {
  _id: string;
  title: string;
  writter: string;
  story_content: string;
  image?: {
    filename: string;
    contentType: string;
    size: number;
    hasImage: boolean;
  };
  createdAt: string;
};

export default function StoryAdmin() {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storydata, setStorydata] = useState<Story[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [writter, setWritter] = useState("");
  const [story_content, setStory_content] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  // Fetch stories
  const fetchstory = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const res = await fetch("https://story-api-kckq.onrender.com/api", {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        mode: "cors", // Enable CORS
      });

      if (!res.ok) {
        throw new Error(
          `API Fetch failed with status ${res.status}: ${res.statusText}`
        );
      }

      const data = await res.json();
      setStorydata(data.data || []);
      setError(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error occurred";
      console.error("Fetch error:", err);
      setError(errorMessage);

      // More detailed error handling
      if (err instanceof TypeError && err.message.includes("Failed to fetch")) {
        alert(
          "Network error: Please check your internet connection or try again later. The server might be temporarily unavailable."
        );
      } else if (err instanceof Error && err.message.includes("CORS")) {
        alert(
          "CORS error: The server needs to allow requests from this domain."
        );
      } else {
        alert(`Failed to fetch stories: ${errorMessage}`);
      }
    } finally {
      if (showLoading) setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchstory(false);
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingStoryId(null);
    setTitle("");
    setWritter("");
    setStory_content("");
    setImage(null);
    setImagePreview(null);
    setRemoveImage(false);
    setModalVisible(true);
  };

  const openEditModal = (story: Story) => {
    setIsEditing(true);
    setEditingStoryId(story._id);
    setTitle(story.title);
    setWritter(story.writter);
    setStory_content(story.story_content);
    setImage(null);
    setImagePreview(null);
    setRemoveImage(false);
    setModalVisible(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setRemoveImage(false);
    }
  };

  const submitStory = async () => {
    if (!title.trim() || !writter.trim() || !story_content.trim()) {
      alert("Please fill all fields");
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();

      formData.append("title", title);
      formData.append("writter", writter);
      formData.append("story_content", story_content);

      if (image) {
        formData.append("image", image);
      }

      if (removeImage) {
        formData.append("removeImage", "true");
      }

      let url = "https://story-api-kckq.onrender.com/api";
      let method = "POST";

      if (isEditing && editingStoryId) {
        url += `/${editingStoryId}`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        body: formData,
        headers: {
          Accept: "application/json",
        },
        mode: "cors",
      });

      if (!res.ok) {
        const errorData = await res
          .json()
          .catch(() => ({ message: `HTTP ${res.status}: ${res.statusText}` }));
        throw new Error(errorData.message || "Failed to submit story");
      }

      await res.json();
      setModalVisible(false);
      alert(
        isEditing
          ? "Story updated successfully!"
          : "Story created successfully!"
      );
      fetchstory();
    } catch (error) {
      console.error("Submit error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      alert(`Failed to submit story: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteStory = async (id: string, title: string) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${title}"? This action cannot be undone.`
      )
    ) {
      try {
        setLoading(true);
        const res = await fetch(
          `https://story-api-kckq.onrender.com/api/${id}`,
          {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            mode: "cors",
          }
        );
        if (!res.ok) {
          throw new Error(
            `Delete failed with status ${res.status}: ${res.statusText}`
          );
        }
        alert("Story deleted successfully!");
        fetchstory();
      } catch (error) {
        console.error("Delete error:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred";
        alert(`Failed to delete story: ${errorMessage}`);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchstory();
  }, []);

  // Filtered stories by search query
  const filteredStories = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return storydata.filter(
      (story) =>
        story.title.toLowerCase().includes(q) ||
        story.writter.toLowerCase().includes(q) ||
        story.story_content.toLowerCase().includes(q)
    );
  }, [storydata, searchQuery]);

  const getWordCount = (text: string) => {
    return text.trim().split(/\s+/).length;
  };

  const StoryCard = ({ story }: { story: Story }) => (
    <div className="bg-zinc-800 rounded-2xl shadow-lg overflow-hidden border border-zinc-700/50 mb-6 hover:shadow-2xl transition-shadow duration-300">
      <div
        className="cursor-pointer"
        onClick={() => window.open(`/story/${story._id}`, "_blank")}>
        {/* Hero section with image or gradient */}
        <div className="relative h-48">
          {story.image?.hasImage ? (
            <img
              src={`https://story-api-kckq.onrender.com/api/${story._id}/image`}
              alt={story.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500" />
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/80 to-transparent" />

          {/* Story metadata overlay */}
          <div className="absolute bottom-3 left-4 right-4">
            <div className="flex items-center justify-between mb-2">
              <div className="bg-black/30 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-white text-xs font-medium">
                  {getWordCount(story.story_content)} words
                </span>
              </div>
              <div className="bg-black/30 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-white text-xs font-medium">
                  {new Date(story.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Content section */}
        <div className="p-5">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-white text-xl font-bold leading-tight flex-1 mr-2 line-clamp-2">
              {story.title}
            </h3>
            {story.image?.hasImage && (
              <Image size={20} className="text-purple-400 flex-shrink-0" />
            )}
          </div>

          <div className="flex items-center mb-4">
            <div className="bg-purple-600/20 p-2 rounded-full mr-3">
              <Edit3 size={12} className="text-purple-400" />
            </div>
            <span className="text-zinc-300 font-medium text-base">
              {story.writter}
            </span>
          </div>

          <p className="text-zinc-400 leading-relaxed text-sm line-clamp-3">
            {story.story_content}
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex border-t border-zinc-700">
        <button
          onClick={() => openEditModal(story)}
          className="flex-1 bg-zinc-700/30 py-4 border-r border-zinc-700 flex items-center justify-center hover:bg-zinc-700/50 transition-colors">
          <Edit3 size={16} className="text-amber-400" />
          <span className="text-amber-400 font-semibold ml-2">Edit</span>
        </button>

        <button
          onClick={() => deleteStory(story._id, story.title)}
          className="flex-1 bg-zinc-700/30 py-4 flex items-center justify-center hover:bg-zinc-700/50 transition-colors">
          <Trash2 size={16} className="text-red-400" />
          <span className="text-red-400 font-semibold ml-2">Delete</span>
        </button>
      </div>
    </div>
  );

  if (loading && storydata.length === 0) {
    return (
      <div className="min-h-screen bg-zinc-900 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
          <p className="text-white mt-4 text-lg">Loading stories...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900">
      {/* Enhanced Header */}
      <div className="bg-gradient-to-b from-zinc-900 to-zinc-800 px-6 pt-6 pb-8 sticky top-0 z-40 border-b border-zinc-700/50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex-1">
              <h1 className="text-3xl font-black text-white mb-2">
                📚 StoryNest Admin
              </h1>
              <p className="text-zinc-400 text-lg">
                {storydata.length} stories • {filteredStories.length} shown
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onRefresh}
                disabled={refreshing}
                className="bg-zinc-800 hover:bg-zinc-700 p-3 rounded-full border border-zinc-600 transition-colors disabled:opacity-50">
                <RefreshCw
                  size={20}
                  className={`text-purple-400 ${
                    refreshing ? "animate-spin" : ""
                  }`}
                />
              </button>

              <button
                onClick={() => window.open("/SaveStory", "_blank")}
                className="bg-purple-600 hover:bg-purple-700 p-3 rounded-full transition-colors">
                <BookOpen size={18} className="text-white" />
              </button>
            </div>
          </div>

          {/* Enhanced Search bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={20} className="text-zinc-400" />
            </div>
            <input
              type="text"
              placeholder="Search stories, writers, or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 text-white pl-12 pr-12 py-4 rounded-full text-base focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            {searchQuery.length > 0 && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-4 flex items-center">
                <X size={18} className="text-zinc-400 hover:text-white" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Story list */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-6 flex items-center justify-between">
            <div className="flex items-center">
              <X size={20} className="text-red-400 mr-3" />
              <div>
                <p className="text-red-400 font-semibold">Connection Error</p>
                <p className="text-red-300 text-sm mt-1">{error}</p>
              </div>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-300 transition-colors">
              <X size={16} />
            </button>
          </div>
        )}

        {loading && storydata.length > 0 && (
          <div className="text-center mb-6 bg-zinc-800/50 rounded-2xl py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500 mx-auto"></div>
            <p className="text-zinc-400 mt-2">Refreshing stories...</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredStories.map((story) => (
            <StoryCard key={story._id} story={story} />
          ))}
        </div>

        {filteredStories.length === 0 && !loading && (
          <div className="text-center mt-20">
            <div className="bg-zinc-800/50 rounded-2xl p-12 max-w-md mx-auto">
              <Search size={48} className="text-zinc-500 mx-auto mb-4" />
              <h3 className="text-zinc-300 text-xl font-medium mb-2">
                No stories found
              </h3>
              <p className="text-zinc-500">
                {searchQuery
                  ? "Try adjusting your search terms"
                  : "Create your first story to get started"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Enhanced FAB */}
      <button
        onClick={openCreateModal}
        className="fixed bottom-8 right-8 bg-purple-600 hover:bg-purple-700 p-4 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 z-50">
        <Plus size={24} className="text-white" />
      </button>

      {/* Enhanced Create/Edit Story Modal */}
      {modalVisible && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
            {submitting && (
              <div className="absolute inset-0 bg-zinc-900/95 flex items-center justify-center z-10">
                <div className="bg-zinc-800 rounded-2xl p-8 text-center border border-zinc-700">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
                  <h3 className="mt-4 text-white font-semibold text-lg">
                    {isEditing ? "Updating story..." : "Creating story..."}
                  </h3>
                  <p className="text-zinc-400 mt-2">
                    Please wait while we process your story
                  </p>
                </div>
              </div>
            )}

            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-zinc-700">
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? "✏️ Edit Story" : "✨ Create Story"}
              </h2>
              <button
                onClick={() => setModalVisible(false)}
                className="bg-zinc-800 hover:bg-zinc-700 p-2 rounded-full transition-colors">
                <X size={20} className="text-zinc-400" />
              </button>
            </div>

            <div className="max-h-[calc(90vh-200px)] overflow-y-auto">
              <div className="p-6 space-y-6">
                {/* Title Input */}
                <div>
                  <label className="block text-white font-semibold mb-2 text-lg">
                    Title
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your story title..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={submitting}
                    className="w-full bg-zinc-800 border border-zinc-700 text-white p-4 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                  />
                </div>

                {/* Writer Input */}
                <div>
                  <label className="block text-white font-semibold mb-2 text-lg">
                    Writer
                  </label>
                  <input
                    type="text"
                    placeholder="Enter writer name..."
                    value={writter}
                    onChange={(e) => setWritter(e.target.value)}
                    disabled={submitting}
                    className="w-full bg-zinc-800 border border-zinc-700 text-white p-4 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                  />
                </div>

                {/* Story Content */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white font-semibold text-lg">
                      Story Content
                    </label>
                    <span className="text-zinc-400 text-sm">
                      {getWordCount(story_content)} words
                    </span>
                  </div>
                  <textarea
                    placeholder="Write your story here..."
                    value={story_content}
                    onChange={(e) => setStory_content(e.target.value)}
                    disabled={submitting}
                    rows={8}
                    className="w-full bg-zinc-800 border border-zinc-700 text-white p-4 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 resize-none"
                  />
                </div>

                {/* Image Upload Section */}
                <div>
                  <label className="block text-white font-semibold mb-4 text-lg">
                    Cover Image
                  </label>

                  {imagePreview ? (
                    <div className="relative bg-zinc-800 rounded-xl border border-zinc-700">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-xl"
                      />
                      <button
                        onClick={() => {
                          setImage(null);
                          setImagePreview(null);
                        }}
                        className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 p-2 rounded-full transition-colors">
                        <X size={16} className="text-white" />
                      </button>
                    </div>
                  ) : (
                    <label className="block border-2 border-dashed border-zinc-700 bg-zinc-800/50 p-8 rounded-xl text-center cursor-pointer hover:border-zinc-600 transition-colors">
                      <Upload
                        size={48}
                        className="text-zinc-500 mx-auto mb-4"
                      />
                      <p className="text-zinc-400 text-lg font-medium mb-1">
                        Upload Cover Image
                      </p>
                      <p className="text-zinc-500">
                        Click to select an image from your computer
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={submitting}
                        className="hidden"
                      />
                    </label>
                  )}

                  {isEditing && !imagePreview && (
                    <div className="mt-4 bg-zinc-800 rounded-xl p-4 border border-zinc-700">
                      <label className="flex items-center cursor-pointer">
                        <div
                          className={`w-6 h-6 border-2 rounded-md mr-3 flex items-center justify-center transition-colors ${
                            removeImage
                              ? "bg-red-500 border-red-500"
                              : "border-zinc-600"
                          }`}>
                          {removeImage && (
                            <Check size={16} className="text-white" />
                          )}
                        </div>
                        <span className="text-zinc-300 font-medium">
                          Remove current cover image
                        </span>
                        <input
                          type="checkbox"
                          checked={removeImage}
                          onChange={(e) => setRemoveImage(e.target.checked)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-6 border-t border-zinc-700">
              <div className="flex gap-4">
                <button
                  onClick={() => setModalVisible(false)}
                  disabled={submitting}
                  className="flex-1 py-3 px-6 border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition-colors disabled:opacity-50">
                  Cancel
                </button>

                <button
                  onClick={submitStory}
                  disabled={submitting}
                  className="flex-1 py-3 px-6 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 text-white font-bold rounded-xl transition-all duration-200 disabled:opacity-50 flex items-center justify-center">
                  {submitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      {isEditing ? "Updating..." : "Creating..."}
                    </>
                  ) : isEditing ? (
                    "Update Story"
                  ) : (
                    "Create Story"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
