import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  addReply,
  CommunityPost,
  createPost,
  getCategoryColor,
  getCategoryIcon,
  getCommunityPosts,
  getUserProfile,
  Reply,
} from '../services/communityService';
import { theme } from '../theme';

interface CommunityForumScreenProps {
  onBack: () => void;
}

export function CommunityForumScreen({ onBack }: CommunityForumScreenProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [filterByZone, setFilterByZone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showNewPost, setShowNewPost] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [userZone, setUserZone] = useState<string>('');

  useEffect(() => {
    loadPosts();
    loadUserProfile();
  }, [filterByZone]);

  const loadPosts = async () => {
    setLoading(true);
    const communityPosts = await getCommunityPosts(filterByZone);
    setPosts(communityPosts);
    setLoading(false);
  };

  const loadUserProfile = async () => {
    const profile = await getUserProfile();
    if (profile) {
      setUserZone(profile.zone);
    }
  };

  const handlePostPress = (post: CommunityPost) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPost(post);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPost(null);
    setReplyText('');
  };

  const handleToggleFilter = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilterByZone(!filterByZone);
  };

  const handleSubmitReply = async () => {
    if (!selectedPost || !replyText.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const newReply = await addReply(selectedPost.id, {
      authorName: 'You',
      authorZone: userZone,
      content: replyText.trim(),
    });

    const updatedPost = {
      ...selectedPost,
      replies: [...selectedPost.replies, newReply],
    };
    
    setSelectedPost(updatedPost);
    setPosts(posts.map(p => p.id === updatedPost.id ? updatedPost : p));
    setReplyText('');
  };

  const formatTimeAgo = (timestamp: string): string => {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (selectedPost) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBackToList}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.postDetail}>
            <View style={styles.postDetailHeader}>
              <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(selectedPost.category) }]}>
                <Text style={styles.categoryBadgeText}>
                  {getCategoryIcon(selectedPost.category)} {selectedPost.category}
                </Text>
              </View>
              <Text style={styles.postDetailMeta}>
                {selectedPost.authorName} • Zone {selectedPost.authorZone} • {formatTimeAgo(selectedPost.timestamp)}
              </Text>
            </View>
            <Text style={styles.postDetailTitle}>{selectedPost.title}</Text>
            <Text style={styles.postDetailContent}>{selectedPost.content}</Text>
            <View style={styles.tagsContainer}>
              {selectedPost.tags.map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
            <View style={styles.postStats}>
              <Text style={styles.postStat}>👍 {selectedPost.likes}</Text>
              <Text style={styles.postStat}>💬 {selectedPost.replies.length}</Text>
            </View>
          </View>

          <View style={styles.repliesSection}>
            <Text style={styles.repliesTitle}>Replies ({selectedPost.replies.length})</Text>
            {selectedPost.replies.map((reply) => (
              <View key={reply.id} style={styles.replyCard}>
                <Text style={styles.replyMeta}>
                  {reply.authorName} • Zone {reply.authorZone} • {formatTimeAgo(reply.timestamp)}
                </Text>
                <Text style={styles.replyContent}>{reply.content}</Text>
                <Text style={styles.replyLikes}>👍 {reply.likes}</Text>
              </View>
            ))}
          </View>

          <View style={styles.replyInputSection}>
            <Text style={styles.replyInputLabel}>Add your reply</Text>
            <TextInput
              style={styles.replyInput}
              placeholder="Share your experience or advice..."
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={replyText}
              onChangeText={setReplyText}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <Pressable
              style={[styles.submitButton, !replyText.trim() && styles.submitButtonDisabled]}
              onPress={handleSubmitReply}
              disabled={!replyText.trim()}
            >
              <Text style={styles.submitButtonText}>Post Reply</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.largeTitle}>Community Forum</Text>
        <Text style={styles.subtitle}>Share experiences with fellow gardeners</Text>
        
        <Pressable style={styles.filterButton} onPress={handleToggleFilter}>
          <Text style={styles.filterButtonText}>
            {filterByZone ? '🌍 Showing nearby zones' : '🌎 Showing all zones'}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading community posts...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {posts.map((post) => (
            <Pressable
              key={post.id}
              style={styles.postCard}
              onPress={() => handlePostPress(post)}
            >
              <View style={styles.postCardHeader}>
                <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(post.category) }]}>
                  <Text style={styles.categoryBadgeText}>
                    {getCategoryIcon(post.category)} {post.category}
                  </Text>
                </View>
                <Text style={styles.postMeta}>
                  {post.authorName} • Zone {post.authorZone}
                </Text>
              </View>
              <Text style={styles.postTitle}>{post.title}</Text>
              <Text style={styles.postPreview} numberOfLines={2}>
                {post.content}
              </Text>
              <View style={styles.tagsContainer}>
                {post.tags.slice(0, 3).map((tag, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.postFooter}>
                <Text style={styles.postStat}>👍 {post.likes}</Text>
                <Text style={styles.postStat}>💬 {post.replies.length}</Text>
                <Text style={styles.postTime}>{formatTimeAgo(post.timestamp)}</Text>
              </View>
            </Pressable>
          ))}

          {posts.length === 0 && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyText}>No posts found</Text>
              <Text style={styles.emptySubtext}>
                {filterByZone
                  ? 'Try showing all zones to see more posts'
                  : 'Be the first to start a conversation!'}
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 16,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  postCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  postMeta: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  postTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  postPreview: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    lineHeight: 20,
    marginBottom: 8,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  tag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  postStat: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  postTime: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.4,
    marginLeft: 'auto',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
  },
  postDetail: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  postDetailHeader: {
    marginBottom: 12,
  },
  postDetailMeta: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginTop: 8,
  },
  postDetailTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  postDetailContent: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
    marginBottom: 16,
  },
  postStats: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
  },
  repliesSection: {
    marginBottom: 20,
  },
  repliesTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  replyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  replyMeta: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 8,
  },
  replyContent: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
    marginBottom: 8,
  },
  replyLikes: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  replyInputSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  replyInputLabel: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  replyInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    minHeight: 100,
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
});
