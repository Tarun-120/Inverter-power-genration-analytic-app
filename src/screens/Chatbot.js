// Chatbot.js
import React, { useState, useRef } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    StatusBar,
    StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { postData } from "../api/apis";
import { format } from "date-fns";

export default function Chatbot({ navigation }) {
    const [messages, setMessages] = useState([
        {
            id: "1",
            text: "Hello! I'm your Solar AI Assistant. How can I help you today?",
            translatedText: "नमस्ते! मैं आपका सोलर एआई सहायक हूं। आज मैं आपकी क्या मदद कर सकता हूं?",
            showTranslated: false,
            sender: "bot",
            timestamp: new Date(),
        },
    ]);
    const [inputText, setInputText] = useState("");
    const [loading, setLoading] = useState(false);
    const flatListRef = useRef();

    const handleSend = async () => {
        if (!inputText.trim() || loading) return;

        const userMessage = {
            id: Date.now().toString(),
            text: inputText.trim(),
            sender: "user",
            timestamp: new Date(),
            translatedText: null,
            showTranslated: false,
        };

        setMessages((prev) => [...prev, userMessage]);
        const messageToSend = inputText.trim();
        setInputText("");
        setLoading(true);

        try {
            const response = await postData("/chatbot/chat/", {
                message: messageToSend,
            });

            const botMessage = {
                id: (Date.now() + 1).toString(),
                text: response.reply || "Sorry, I couldn't understand that. Could you please rephrase?",
                translatedText: null,
                showTranslated: false,
                sender: "bot",
                timestamp: new Date(),
            };

            setMessages((prev) => [...prev, botMessage]);
        } catch (error) {
            console.error("Chatbot Error:", error);
            const errorMessage = {
                id: (Date.now() + 1).toString(),
                text: "Oops! My solar panels are a bit clouded right now. Please try again later.",
                translatedText: null,
                showTranslated: false,
                sender: "bot",
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };

    const handleTranslate = async (messageId, text) => {
        const messageIndex = messages.findIndex(m => m.id === messageId);
        if (messageIndex === -1) return;

        const message = messages[messageIndex];

        if (message.translatedText) {
            const newMessages = [...messages];
            newMessages[messageIndex] = { ...message, showTranslated: !message.showTranslated };
            setMessages(newMessages);
            return;
        }

        try {
            const targetLang = "hi";
            const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`);
            const data = await response.json();
            const translated = data[0].map(item => item[0]).join('');

            const newMessages = [...messages];
            newMessages[messageIndex] = {
                ...message,
                translatedText: translated,
                showTranslated: true
            };
            setMessages(newMessages);
        } catch (error) {
            console.error("Translation Error:", error);
            const newMessages = [...messages];
            newMessages[messageIndex] = {
                ...message,
                translatedText: text + " (Hindi Translation Unavailable)",
                showTranslated: true
            };
            setMessages(newMessages);
        }
    };

    const renderMessage = ({ item }) => {
        const isBot = item.sender === "bot";
        return (
            <View style={[styles.messageRow, isBot ? styles.botRow : styles.userRow]}>
                {isBot && (
                    <View style={styles.botIconContainer}>
                        <Ionicons name="chatbubble-ellipses" size={16} color="#E97451" />
                    </View>
                )}
                <View
                    style={[
                        styles.bubble,
                        isBot ? styles.botBubble : styles.userBubble,
                        { maxWidth: "80%" }
                    ]}
                >
                    <Text style={[styles.messageText, isBot ? styles.botText : styles.userText]}>
                        {item.showTranslated ? item.translatedText : item.text}
                    </Text>
                    <View style={styles.messageFooter}>
                        <Text style={[styles.timestamp, isBot ? styles.botTimestamp : styles.userTimestamp]}>
                            {format(item.timestamp, "hh:mm a")}
                        </Text>
                        {isBot && (
                            <TouchableOpacity
                                onPress={() => handleTranslate(item.id, item.text)}
                                style={styles.translateIcon}
                            >
                                <MaterialIcons
                                    name="translate"
                                    size={14}
                                    color={item.showTranslated ? "#E97451" : "#9CA3AF"}
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="chevron-back" size={24} color="#374151" />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <View style={styles.avatar}>
                        <Ionicons name="planet" size={20} color="white" />
                    </View>
                    <View style={styles.statusContainer}>
                        <Text style={styles.headerTitle}>Solar AI</Text>
                        <View style={styles.onlineBadge}>
                            <View style={styles.onlineDot} />
                            <Text style={styles.onlineText}>Always online</Text>
                        </View>
                    </View>
                </View>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderMessage}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    onContentSizeChange={() =>
                        flatListRef.current?.scrollToEnd({ animated: true })
                    }
                    onLayout={() =>
                        flatListRef.current?.scrollToEnd({ animated: true })
                    }
                />

                {loading && (
                    <View style={styles.loadingContainer}>
                        <View style={styles.loadingAvatar}>
                            <ActivityIndicator size="small" color="#E97451" />
                        </View>
                        <Text style={styles.loadingText}>AI is calculating...</Text>
                    </View>
                )}

                {/* Input Area */}
                <View style={styles.inputArea}>
                    <TextInput
                        style={styles.input}
                        placeholder="Ask about your energy..."
                        value={inputText}
                        onChangeText={setInputText}
                        multiline={false}
                        placeholderTextColor="#9CA3AF"
                        importantForAutofill="no"
                        autoCapitalize="sentences"
                        autoCorrect={true}
                    />
                    <TouchableOpacity
                        onPress={handleSend}
                        disabled={!inputText.trim() || loading}
                        style={[
                            styles.sendButton,
                            (!inputText.trim() || loading) ? styles.sendButtonDisabled : styles.sendButtonEnabled
                        ]}
                    >
                        <Ionicons
                            name="send"
                            size={20}
                            color={(!inputText.trim() || loading) ? "#9CA3AF" : "white"}
                        />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F9FAFB",
    },
    header: {
        backgroundColor: "white",
        paddingHorizontal: 20,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    backButton: {
        padding: 5,
        marginRight: 10,
    },
    headerContent: {
        flexDirection: "row",
        alignItems: "center",
    },
    avatar: {
        width: 38,
        height: 38,
        backgroundColor: "#E97451",
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
    },
    statusContainer: {
        marginLeft: 12,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#111827",
    },
    onlineBadge: {
        flexDirection: "row",
        alignItems: "center",
    },
    onlineDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#10B981",
        marginRight: 6,
    },
    onlineText: {
        fontSize: 12,
        color: "#6B7280",
    },
    listContent: {
        padding: 20,
        paddingBottom: 25,
    },
    messageRow: {
        flexDirection: "row",
        marginBottom: 16,
    },
    botRow: {
        justifyContent: "flex-start",
    },
    userRow: {
        justifyContent: "flex-end",
    },
    botIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#FEEBE3",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 8,
        marginTop: "auto",
        marginBottom: 2,
    },
    bubble: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 18,
    },
    botBubble: {
        backgroundColor: "white",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderBottomLeftRadius: 4,
    },
    userBubble: {
        backgroundColor: "#E97451",
        borderBottomRightRadius: 4,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    botText: {
        color: "#1F2937",
    },
    userText: {
        color: "white",
    },
    timestamp: {
        fontSize: 10,
        marginTop: 4,
    },
    botTimestamp: {
        color: "#9CA3AF",
    },
    userTimestamp: {
        color: "#FEEBE3",
    },
    messageFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 4,
    },
    translateIcon: {
        marginLeft: 8,
        padding: 2,
    },
    loadingContainer: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
    },
    loadingAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#FEEBE3",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 8,
    },
    loadingText: {
        fontSize: 12,
        color: "#9CA3AF",
        fontStyle: "italic",
    },
    inputArea: {
        padding: 12,
        backgroundColor: "white",
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB",
        flexDirection: "row",
        alignItems: "center",
    },
    input: {
        flex: 1,
        backgroundColor: "#F3F4F6",
        borderRadius: 22,
        paddingHorizontal: 18,
        paddingVertical: 10,
        color: "#111827",
        marginRight: 10,
        fontSize: 16,
        maxHeight: 100,
    },
    sendButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
    },
    sendButtonEnabled: {
        backgroundColor: "#E97451",
    },
    sendButtonDisabled: {
        backgroundColor: "#F3F4F6",
    },
});
